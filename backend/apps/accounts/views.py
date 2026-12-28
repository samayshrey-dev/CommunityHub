from django.conf import settings
from django.core.mail import send_mail
from django.db import transaction
from django.utils import timezone
from drf_spectacular.utils import extend_schema
from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken

from apps.providers.models import SkillProvider
from .models import EmailVerificationToken, PasswordResetToken, User
from .serializers import (
    ForgotPasswordSerializer,
    LoginSerializer,
    LogoutSerializer,
    ResetPasswordSerializer,
    SignupSerializer,
    UserSerializer,
    VerifyEmailSerializer,
)


def _send_verification_email(user: User, token_obj: EmailVerificationToken):
    verify_url = f'{settings.FRONTEND_URL}/verify-email?token={token_obj.token}'
    send_mail(
        subject='Verify your Community EventHub email',
        message=(
            f'Hello {user.full_name},\n\n'
            f'Confirm your Community EventHub account using this link:\n{verify_url}\n\n'
            f'Verification token: {token_obj.token}\n'
        ),
        from_email=settings.DEFAULT_FROM_EMAIL,
        recipient_list=[user.email],
        fail_silently=True,
    )


class SignupView(APIView):
    permission_classes = [permissions.AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = 'auth'

    @extend_schema(request=SignupSerializer, responses={201: UserSerializer})
    @transaction.atomic
    def post(self, request):
        serializer = SignupSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        prof_title = request.data.get('professional_title') or 'Community Skill Practitioner'
        expertise = request.data.get('expertise') or 'Workshop Facilitation'

        user = serializer.save()
        if user.role == 'provider':
            SkillProvider.objects.create(
                user=user,
                professional_title=prof_title,
                expertise=expertise,
                skills=[expertise],
                verification_status='verified',
            )

        token_obj = EmailVerificationToken.create_for_user(user)
        _send_verification_email(user, token_obj)

        refresh = RefreshToken.for_user(user)
        return Response(
            {
                'user': UserSerializer(user).data,
                'access': str(refresh.access_token),
                'refresh': str(refresh),
                'verification_token': token_obj.token if settings.DEBUG else None,
                'message': 'Account created. Please check your inbox to verify your email.',
            },
            status=status.HTTP_201_CREATED,
        )


class VerifyEmailView(APIView):
    permission_classes = [permissions.AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = 'auth'

    @extend_schema(request=VerifyEmailSerializer, responses={200: UserSerializer})
    def post(self, request):
        serializer = VerifyEmailSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        token_str = serializer.validated_data['token']

        token_obj = EmailVerificationToken.objects.select_related('user').filter(token=token_str).first()
        if not token_obj or not token_obj.is_valid():
            return Response(
                {'detail': 'Invalid or expired verification token.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        token_obj.used_at = timezone.now()
        token_obj.save(update_fields=['used_at'])

        user = token_obj.user
        user.is_email_verified = True
        user.account_status = 'active'
        user.save(update_fields=['is_email_verified', 'account_status'])

        return Response(
            {'message': 'Email verified successfully.', 'user': UserSerializer(user).data},
            status=status.HTTP_200_OK,
        )


class ResendVerificationView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    @extend_schema(request=None, responses={200: dict})
    def post(self, request):
        user = request.user
        if user.is_email_verified:
            return Response({'message': 'Email is already verified.'})
        token_obj = EmailVerificationToken.create_for_user(user)
        _send_verification_email(user, token_obj)
        return Response(
            {
                'message': 'Verification email dispatched.',
                'verification_token': token_obj.token if settings.DEBUG else None,
            }
        )


class LoginView(APIView):
    permission_classes = [permissions.AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = 'auth'

    @extend_schema(request=LoginSerializer, responses={200: UserSerializer})
    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.validated_data['user']
        refresh = RefreshToken.for_user(user)
        return Response(
            {
                'user': UserSerializer(user).data,
                'access': str(refresh.access_token),
                'refresh': str(refresh),
            },
            status=status.HTTP_200_OK,
        )


class LogoutView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    @extend_schema(request=LogoutSerializer, responses={200: dict})
    def post(self, request):
        serializer = LogoutSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            token = RefreshToken(serializer.validated_data['refresh'])
            token.blacklist()
        except Exception:
            return Response({'detail': 'Invalid refresh token.'}, status=status.HTTP_400_BAD_REQUEST)
        return Response({'message': 'Logged out successfully.'}, status=status.HTTP_200_OK)


class ForgotPasswordView(APIView):
    permission_classes = [permissions.AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = 'auth'

    @extend_schema(request=ForgotPasswordSerializer, responses={200: dict})
    def post(self, request):
        serializer = ForgotPasswordSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        email = serializer.validated_data['email'].strip().lower()
        user = User.objects.filter(email=email).first()

        debug_token = None
        if user:
            token_obj = PasswordResetToken.create_for_user(user)
            debug_token = token_obj.token if settings.DEBUG else None
            reset_url = f'{settings.FRONTEND_URL}/reset-password?token={token_obj.token}'
            send_mail(
                subject='Reset your Community EventHub password',
                message=(
                    f'Hello {user.full_name},\n\n'
                    f'Use this time-limited link to reset your password (valid 30 minutes):\n'
                    f'{reset_url}\n\nReset token: {token_obj.token}\n'
                ),
                from_email=settings.DEFAULT_FROM_EMAIL,
                recipient_list=[user.email],
                fail_silently=True,
            )

        return Response(
            {
                'message': 'If an account matches that email, password reset instructions have been sent.',
                'reset_token': debug_token,
            },
            status=status.HTTP_200_OK,
        )


class ResetPasswordView(APIView):
    permission_classes = [permissions.AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = 'auth'

    @extend_schema(request=ResetPasswordSerializer, responses={200: dict})
    def post(self, request):
        serializer = ResetPasswordSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        token_str = serializer.validated_data['token']
        new_password = serializer.validated_data['new_password']

        token_obj = PasswordResetToken.objects.select_related('user').filter(token=token_str).first()
        if not token_obj or not token_obj.is_valid():
            return Response(
                {'detail': 'Invalid or expired password reset token.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        user = token_obj.user
        user.set_password(new_password)
        user.save(update_fields=['password'])

        token_obj.used_at = timezone.now()
        token_obj.save(update_fields=['used_at'])

        return Response({'message': 'Password reset successful. Please sign in.'})


class MeView(generics.RetrieveUpdateAPIView):
    serializer_class = UserSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_object(self):
        return self.request.user
