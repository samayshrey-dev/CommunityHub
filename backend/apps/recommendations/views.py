from django.db.models import Avg
from drf_spectacular.utils import extend_schema
from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView
from apps.events.models import Event
from .engine import RecommendationEngine
from .models import RecommendationImpression


class PersonalizedRecommendationsView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    @extend_schema(responses={200: dict})
    def get(self, request):
        limit = min(12, max(1, int(request.query_params.get('limit', 6))))
        engine = RecommendationEngine()
        items = engine.recommend_for_user(request.user, limit=limit)
        paths = engine.build_learning_paths(request.user, items)

        # Log shown impressions idempotently per session/day for evaluation metrics
        for item in items[:4]:
            if not RecommendationImpression.objects.filter(
                user=request.user,
                event_id=item['id'],
                action='shown',
            ).exists():
                RecommendationImpression.objects.create(
                    user=request.user,
                    event_id=item['id'],
                    score=item.get('recommendation_score', 0.0),
                    matched_signals=item.get('match_reasons', []),
                    action='shown',
                )

        return Response(
            {
                'algorithm': engine.ALGORITHM_LABEL,
                'count': len(items),
                'results': items,
                'learning_paths': paths,
            }
        )


class SimilarWorkshopsView(APIView):
    permission_classes = [permissions.AllowAny]

    @extend_schema(responses={200: dict})
    def get(self, request):
        event_id = request.query_params.get('event_id')
        if not event_id or not str(event_id).isdigit():
            return Response({'count': 0, 'results': []})
        limit = min(8, max(1, int(request.query_params.get('limit', 4))))
        engine = RecommendationEngine()
        items = engine.similar_to_event(int(event_id), limit=limit)
        return Response({'algorithm': engine.ALGORITHM_LABEL, 'count': len(items), 'results': items})


class RecommendationFeedbackView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    @extend_schema(request=dict, responses={201: dict})
    def post(self, request):
        event_id = request.data.get('event_id')
        action_name = request.data.get('action', 'clicked')
        if action_name not in ('shown', 'clicked', 'registered', 'dismissed'):
            return Response({'detail': 'Invalid feedback action.'}, status=status.HTTP_400_BAD_REQUEST)
        event = Event.objects.filter(pk=event_id, is_archived=False).first()
        if not event:
            return Response({'detail': 'Event not found.'}, status=status.HTTP_404_NOT_FOUND)

        imp = RecommendationImpression.objects.create(
            user=request.user,
            event=event,
            score=float(request.data.get('score', 0.0) or 0.0),
            matched_signals=request.data.get('match_reasons', []),
            action=action_name,
        )
        return Response({'id': imp.id, 'action': imp.action}, status=status.HTTP_201_CREATED)


class RecommendationMetricsView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    @extend_schema(responses={200: dict})
    def get(self, request):
        qs = RecommendationImpression.objects.all()
        if request.user.role == 'resident':
            qs = qs.filter(user=request.user)

        shown = qs.filter(action='shown').count()
        clicked = qs.filter(action='clicked').count()
        registered = qs.filter(action='registered').count()
        dismissed = qs.filter(action='dismissed').count()
        avg_score = qs.aggregate(avg=Avg('score'))['avg'] or 0.0

        ctr_pct = round((clicked / shown) * 100, 1) if shown else 0.0
        conversion_pct = round((registered / shown) * 100, 1) if shown else 0.0

        return Response(
            {
                'algorithm': RecommendationEngine.ALGORITHM_LABEL,
                'impressions_shown': shown,
                'clicks': clicked,
                'conversions': registered,
                'dismissals': dismissed,
                'ctr_pct': ctr_pct,
                'conversion_rate_pct': conversion_pct,
                'average_match_score': round(float(avg_score), 1),
            }
        )
