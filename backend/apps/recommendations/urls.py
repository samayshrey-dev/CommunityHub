from django.urls import path
from .views import (
    PersonalizedRecommendationsView,
    RecommendationFeedbackView,
    RecommendationMetricsView,
    SimilarWorkshopsView,
)

urlpatterns = [
    path('', PersonalizedRecommendationsView.as_view(), name='recommendations-list'),
    path('similar/', SimilarWorkshopsView.as_view(), name='recommendations-similar'),
    path('feedback/', RecommendationFeedbackView.as_view(), name='recommendations-feedback'),
    path('metrics/', RecommendationMetricsView.as_view(), name='recommendations-metrics'),
]
