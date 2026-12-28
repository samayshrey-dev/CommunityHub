from django.utils import timezone
from apps.events.models import Event
from apps.events.serializers import EventSerializer
from apps.registrations.models import Registration

LEVEL_ORDER = {
    'beginner': 1,
    'all_levels': 2,
    'intermediate': 3,
    'advanced': 4,
}


class RecommendationEngine:
    """
    Transparent multi-signal deterministic workshop recommendation scorer.
    Combines declared user interests, past category & skill affinity, next-level learning
    progression, residential society proximity, fill momentum, and schedule proximity.
    (Explicitly rule-based and explainable; does not claim ML black-box inference.)
    """

    ALGORITHM_LABEL = 'Transparent Multi-Signal Scorer v2'

    def recommend_for_user(self, user, limit: int = 6):
        approved_events = (
            Event.objects.select_related('provider__user', 'society', 'venue', 'skill_category', 'skill')
            .prefetch_related('reviews', 'class_sessions', 'materials', 'learning_program', 'registrations')
            .filter(
                is_archived=False,
                approval_status__in=['approved', 'rescheduled'],
            )
        )

        user_regs = Registration.objects.select_related('event__society', 'event__skill').filter(
            resident=user,
            registration_status__in=['confirmed', 'waitlisted'],
        )
        registered_event_ids = {r.event_id for r in user_regs}
        past_categories = {r.event.category for r in user_regs}
        past_skills = {r.event.skill_id for r in user_regs if r.event.skill_id}
        past_societies = {r.event.society_id for r in user_regs}
        max_past_level = max([LEVEL_ORDER.get(r.event.skill_level, 1) for r in user_regs], default=1)
        preferred_categories = set(getattr(user, 'preferred_categories', []) or [])
        preferred_level = getattr(user, 'preferred_skill_level', 'all_levels') or 'all_levels'
        hint_society = getattr(user, 'society_id_hint', None)
        today = timezone.localdate()

        scored = []
        for event in approved_events:
            if event.id in registered_event_ids:
                continue

            score = 0.0
            reasons = []

            if event.category in preferred_categories:
                score += 35.0
                reasons.append(f'Matches your declared interest in {event.category}')

            if event.category in past_categories:
                score += 22.0
                reasons.append(f'Builds on your previous {event.category} sessions')

            if event.skill_id and event.skill_id in past_skills:
                score += 14.0
                reasons.append(f'Continues your {event.skill.name} skill track')

            event_level_rank = LEVEL_ORDER.get(event.skill_level, 2)
            if event_level_rank == min(4, max_past_level + 1) and past_categories:
                score += 12.0
                reasons.append(f'Next learning step ({event.skill_level.replace("_", " ")})')
            elif preferred_level != 'all_levels' and (
                event.skill_level == preferred_level or event.skill_level == 'all_levels'
            ):
                score += 15.0
                reasons.append(f'Suited for {event.skill_level.replace("_", " ")} learners')

            if hint_society and event.society_id == hint_society:
                score += 22.0
                reasons.append(f'Steps away inside {event.society.name}')
            elif event.society_id in past_societies:
                score += 18.0
                reasons.append(f'Hosted at {event.society.name}')

            fill_ratio = event.current_registrations / max(1, event.max_participants)
            score += round(fill_ratio * 15.0, 2)
            if fill_ratio >= 0.6 and event.current_registrations < event.max_participants:
                reasons.append('High resident interest — limited seats left')
            elif event.current_registrations >= event.max_participants and event.allow_waitlist:
                score -= 5.0
                reasons.append('Waitlist open for auto-promotion')

            days_away = (event.event_date - today).days
            if 0 <= days_away <= 7:
                score += 8.0
                reasons.append('Happening within 7 days')

            if not reasons:
                reasons.append('Top-rated neighborhood learning workshop')

            scored.append((score, event, reasons))

        scored.sort(key=lambda item: (-item[0], item[1].event_date))
        results = []
        for score, event, reasons in scored[:limit]:
            payload = EventSerializer(event).data
            payload['recommendation_score'] = round(score, 1)
            payload['match_reasons'] = reasons
            payload['scoring_method'] = self.ALGORITHM_LABEL
            results.append(payload)
        return results

    def similar_to_event(self, event_id: int, limit: int = 4):
        target = Event.objects.select_related('society', 'skill', 'skill_category').filter(
            pk=event_id, is_archived=False
        ).first()
        if not target:
            return []

        candidates = (
            Event.objects.select_related('provider__user', 'society', 'venue', 'skill_category', 'skill')
            .prefetch_related('reviews', 'class_sessions', 'materials', 'learning_program', 'registrations')
            .filter(is_archived=False, approval_status__in=['approved', 'rescheduled'])
            .exclude(pk=target.id)
        )

        scored = []
        target_rank = LEVEL_ORDER.get(target.skill_level, 2)
        for ev in candidates:
            score = 0.0
            reasons = []
            if ev.skill_id and ev.skill_id == target.skill_id:
                score += 40.0
                reasons.append(f'Same skill focus: {ev.skill.name}')
            if ev.category == target.category:
                score += 30.0
                reasons.append(f'Same category: {ev.category}')
            if ev.society_id == target.society_id:
                score += 18.0
                reasons.append(f'Also at {ev.society.name}')
            if ev.provider_id == target.provider_id:
                score += 14.0
                reasons.append(f'Same instructor: {ev.provider.user.full_name}')
            if LEVEL_ORDER.get(ev.skill_level, 2) == target_rank + 1:
                score += 10.0
                reasons.append('Natural next skill progression')
            if score > 0:
                scored.append((score, ev, reasons))

        scored.sort(key=lambda item: (-item[0], item[1].event_date))
        results = []
        for score, ev, reasons in scored[:limit]:
            payload = EventSerializer(ev).data
            payload['recommendation_score'] = round(score, 1)
            payload['match_reasons'] = reasons
            payload['scoring_method'] = self.ALGORITHM_LABEL
            results.append(payload)
        return results

    def build_learning_paths(self, user, recommendations: list[dict]) -> list[dict]:
        by_category: dict[str, list[dict]] = {}
        for item in recommendations:
            by_category.setdefault(item['category'], []).append(item)

        paths = []
        for cat, items in list(by_category.items())[:3]:
            ordered = sorted(items, key=lambda i: LEVEL_ORDER.get(i.get('skill_level', 'all_levels'), 2))
            paths.append(
                {
                    'track_title': f'{cat} Progression Track',
                    'category': cat,
                    'steps': [
                        {
                            'step': idx + 1,
                            'event_id': ev['id'],
                            'title': ev['title'],
                            'skill_level': ev['skill_level'],
                            'society_name': ev['society_name'],
                            'event_date': ev['event_date'],
                        }
                        for idx, ev in enumerate(ordered[:3])
                    ],
                }
            )
        return paths
