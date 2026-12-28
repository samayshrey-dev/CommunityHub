from datetime import date, time, timedelta
from django.core.management.base import BaseCommand
from django.db import transaction

from apps.accounts.models import User
from apps.events.models import (
    ClassSession,
    Event,
    LearningProgram,
    Skill,
    SkillCategory,
    WorkshopMaterial,
)
from apps.notifications.models import Notification
from apps.providers.models import ProviderAvailability, ProviderSkill, SkillProvider
from apps.registrations.models import Registration
from apps.reviews.models import Review
from apps.societies.models import Society
from apps.venues.models import Venue


CATEGORIES_CATALOG = [
    {
        'name': 'Music & Performing Arts',
        'icon_name': 'Music',
        'accent_color': '#7047EB',
        'surface_color': '#F1ECFF',
        'banner_url': '/images/sound-music.jpg',
        'description': 'Vocal coaching, instrumental mastery, ensemble salons, and digital music production.',
        'skills': [
            'Singing and Vocal Training',
            'Piano and Keyboard',
            'Guitar Lessons',
            'Drums and Percussion',
            'Violin',
            'Music Production',
            'Classical Music',
            'Western Music',
        ],
    },
    {
        'name': 'Dance & Movement',
        'icon_name': 'Sparkles',
        'accent_color': '#45218F',
        'surface_color': '#F8F6FC',
        'banner_url': '/images/yoga-sunrise.jpg',
        'description': 'Expressive choreography, rhythm conditioning, and joyful group movement classes.',
        'skills': [
            'Bollywood Dance',
            'Hip-Hop',
            'Contemporary Dance',
            'Classical Dance',
            'Salsa',
            'Zumba',
            'Freestyle Dance',
        ],
    },
    {
        'name': 'Art & Creativity',
        'icon_name': 'Palette',
        'accent_color': '#7047EB',
        'surface_color': '#F1ECFF',
        'banner_url': '/images/design-sketch.jpg',
        'description': 'Studio painting, wheel ceramics, calligraphy, photography, and tactile craft salons.',
        'skills': [
            'Painting',
            'Sketching',
            'Watercolour Painting',
            'Acrylic Painting',
            'Digital Art',
            'Photography',
            'Pottery',
            'Craft Making',
            'Calligraphy',
        ],
    },
    {
        'name': 'Technology & Programming',
        'icon_name': 'Code2',
        'accent_color': '#45218F',
        'surface_color': '#EDE6FF',
        'banner_url': '/images/robotics-kids.jpg',
        'description': 'Hands-on coding cohorts, AI & machine learning labs, robotics, and web engineering.',
        'skills': [
            'Python Programming',
            'Java Programming',
            'C and C++ Programming',
            'Web Development',
            'React.js',
            'App Development',
            'Artificial Intelligence',
            'Machine Learning',
            'Robotics',
            'Data Science',
            'Cybersecurity',
        ],
    },
    {
        'name': 'Fitness & Wellness',
        'icon_name': 'HeartPulse',
        'accent_color': '#7047EB',
        'surface_color': '#F8F6FC',
        'banner_url': '/images/yoga-sunrise.jpg',
        'description': 'Mindful breathwork, strength mobility, self-defence, and holistic nutrition workshops.',
        'skills': [
            'Yoga',
            'Meditation',
            'Personal Fitness',
            'Dance Fitness',
            'Self Defence',
            'Nutrition Workshops',
        ],
    },
    {
        'name': 'Cooking & Lifestyle',
        'icon_name': 'ChefHat',
        'accent_color': '#45218F',
        'surface_color': '#F1ECFF',
        'banner_url': '/images/culinary-sourdough.jpg',
        'description': 'Artisanal baking, regional and global culinary labs, urban gardening, and home DIY.',
        'skills': [
            'Baking',
            'Cooking',
            'Indian Cuisine',
            'International Cuisine',
            'Cake Decorating',
            'Gardening',
            'DIY Workshops',
        ],
    },
    {
        'name': 'Academic & Professional Development',
        'icon_name': 'GraduationCap',
        'accent_color': '#7047EB',
        'surface_color': '#EDE6FF',
        'banner_url': '/images/hero-workshop.jpg',
        'description': 'STEM enrichment, public speaking, financial literacy, writing, and career mentorship.',
        'skills': [
            'Mathematics',
            'Science',
            'English Communication',
            'Public Speaking',
            'Creative Writing',
            'Financial Literacy',
            'Interview Preparation',
            'Career Development',
        ],
    },
]


class Command(BaseCommand):
    help = 'Seed Community EventHub with 7 skill categories, 55 skills, instructors, societies, and workshops.'

    @transaction.atomic
    def handle(self, *args, **options):
        # 1. Seed Skill Categories & Skills
        categories_map = {}
        skills_map = {}
        for idx, cat_spec in enumerate(CATEGORIES_CATALOG):
            cat, _ = SkillCategory.objects.update_or_create(
                name=cat_spec['name'],
                defaults={
                    'icon_name': cat_spec['icon_name'],
                    'accent_color': cat_spec['accent_color'],
                    'surface_color': cat_spec['surface_color'],
                    'banner_url': cat_spec['banner_url'],
                    'description': cat_spec['description'],
                    'display_order': idx + 1,
                    'is_active': True,
                },
            )
            categories_map[cat.name] = cat
            for skill_name in cat_spec['skills']:
                sk, _ = Skill.objects.update_or_create(
                    category=cat,
                    name=skill_name,
                    defaults={
                        'description': f'Guided community learning in {skill_name}.',
                        'is_active': True,
                    },
                )
                skills_map[skill_name] = sk

        # 2. Seed Users
        admin_user, _ = User.objects.get_or_create(
            email='admin@eventhub.local',
            defaults={
                'full_name': 'Rohan Kulkarni',
                'role': 'admin',
                'phone_number': '+91 98450 11223',
                'is_email_verified': True,
                'account_status': 'active',
            },
        )
        admin_user.set_password('EventHubAdmin123!')
        admin_user.save()

        resident_user, _ = User.objects.get_or_create(
            email='resident@eventhub.local',
            defaults={
                'full_name': 'Isha Verma',
                'role': 'resident',
                'phone_number': '+91 98450 33445',
                'apartment_unit': 'Veranda B-402',
                'preferred_categories': ['Art & Creativity', 'Technology & Programming', 'Music & Performing Arts'],
                'preferred_skill_level': 'beginner',
                'is_email_verified': True,
                'account_status': 'active',
            },
        )
        resident_user.set_password('EventHubResident123!')
        resident_user.save()

        resident_two, _ = User.objects.get_or_create(
            email='aarav@eventhub.local',
            defaults={
                'full_name': 'Aarav Nair',
                'role': 'resident',
                'phone_number': '+91 98450 77889',
                'apartment_unit': 'Meridian A-704',
                'preferred_categories': ['Cooking & Lifestyle', 'Technology & Programming'],
                'preferred_skill_level': 'intermediate',
                'is_email_verified': True,
                'account_status': 'active',
            },
        )
        resident_two.set_password('EventHubResident123!')
        resident_two.save()

        # 3. Seed Societies & Venues
        societies_spec = [
            ('The Veranda Residences', '100 Feet Road, Indiranagar', 'Indiranagar', 12.978400, 77.640800, 420),
            ('Meridian Gardens', '80 Feet Road, Koramangala 4th Block', 'Koramangala', 12.935200, 77.624500, 680),
            ('Solstice Enclave', 'Sankey Tank Road, Sadashivanagar', 'Sadashivanagar', 13.006800, 77.581200, 310),
            ('Atelier Heights', '27th Main, HSR Sector 2', 'HSR Sector 2', 12.912100, 77.644600, 540),
        ]
        societies = {}
        for name, address, neighborhood, lat, lng, households in societies_spec:
            soc, _ = Society.objects.update_or_create(
                name=name,
                defaults={
                    'address': address,
                    'neighborhood': neighborhood,
                    'city': 'Bengaluru',
                    'latitude': lat,
                    'longitude': lng,
                    'description': f'Vibrant residential community in {neighborhood} with dedicated learning pavilions.',
                    'administrator': admin_user,
                    'total_residents': households,
                    'verification_status': 'verified',
                },
            )
            societies[name] = soc

        venues_spec = [
            ('The Veranda Residences', 'Glasshouse Pavilion', 24, ['3-Phase Kiln Power', 'Acoustic Glass', 'Oak Workbenches'], 88, 'Thu, 6:00 PM', 'active'),
            ('The Veranda Residences', 'Rooftop Deck 04', 26, ['Lantern Lighting', 'Cork Mat Storage'], 76, 'Fri, 6:15 AM', 'active'),
            ('Meridian Gardens', 'Cedar Terrace', 30, ['Water Tap', 'Festoon Lighting', 'Shade Pergola'], 74, 'Fri, 5:00 PM', 'active'),
            ('Meridian Gardens', 'Communal Kitchen', 14, ['Deck Ovens', 'Induction Islands', 'Cold Storage'], 92, 'Sun, 10:30 AM', 'reserved'),
            ('Solstice Enclave', 'Acoustic Lounge', 20, ['Quadraphonic Monitors', 'Vinyl Turntable', 'Acoustic Guitars'], 69, 'Sat, 7:00 PM', 'active'),
            ('Solstice Enclave', 'Timber Makerspace', 18, ['High-Speed WiFi', '4K Display', 'Soldering Stations'], 64, 'Tomorrow, 4:00 PM', 'active'),
            ('Atelier Heights', 'Banyan Amphitheatre', 28, ['Open Courtyard', 'Easels & Tables'], 72, 'Mon, 4:30 PM', 'active'),
            ('Atelier Heights', 'Sky Conservatory', 48, ['Modular Tables', 'Courtyard Access'], 81, 'Sat, 11:00 AM', 'active'),
        ]
        venues = {}
        for soc_name, v_name, cap, facs, util, nxt, st in venues_spec:
            v, _ = Venue.objects.update_or_create(
                society=societies[soc_name],
                name=v_name,
                defaults={
                    'capacity': cap,
                    'facilities': facs,
                    'utilization_pct': util,
                    'next_available': nxt,
                    'availability_status': st,
                },
            )
            venues[(soc_name, v_name)] = v

        resident_user.society_id_hint = societies['The Veranda Residences'].id
        resident_user.save(update_fields=['society_id_hint'])

        # 4. Seed Rich Instructor Profiles
        providers_spec = [
            {
                'email': 'anya@eventhub.local',
                'name': 'Anya Deshmukh',
                'title': 'Studio Ceramicist & Visual Artist',
                'expertise': 'Pottery, Watercolour Painting & Sketching',
                'photo': '/images/pottery-session.jpg',
                'skills': ['Pottery', 'Watercolour Painting', 'Sketching', 'Calligraphy'],
                'years': 8,
                'desc': 'NID-trained studio artist bringing tactile wheel-throwing and botanical watercolour cohorts directly into residential clubhouses.',
                'qualifications': ['B.Des Ceramic & Glass Design, NID', 'Artist-in-Residence, Kyoto Craft Studio'],
                'certifications': ['Certified Art Educator (CAE)', 'Kiln Safety & Material Stewardship'],
                'levels': ['beginner', 'intermediate'],
                'languages': ['English', 'Hindi', 'Marathi'],
                'locations': ['Indiranagar', 'HSR Sector 2'],
                'portfolio': [
                    {'type': 'image', 'url': '/images/pottery-session.jpg', 'caption': 'Stoneware Wheel Cohort'},
                    {'type': 'image', 'url': '/images/design-sketch.jpg', 'caption': 'Courtyard Watercolour Studies'},
                ],
                'rating': 4.96,
                'hosted': 84,
            },
            {
                'email': 'kabir@eventhub.local',
                'name': 'Kabir Malhotra',
                'title': 'Culinary Instructor & Pastry Mentor',
                'expertise': 'Baking, Indian Cuisine & International Cuisine',
                'photo': '/images/culinary-sourdough.jpg',
                'skills': ['Baking', 'Cooking', 'Indian Cuisine', 'International Cuisine', 'Cake Decorating'],
                'years': 7,
                'desc': 'Former Le Cordon Bleu culinary R&D chef hosting hands-on baking, regional Indian, and fermentation sessions in society kitchens.',
                'qualifications': ['Diplôme de Boulangerie, Le Cordon Bleu'],
                'certifications': ['FSSAI Food Safety Supervisor'],
                'levels': ['beginner', 'intermediate', 'advanced'],
                'languages': ['English', 'Hindi', 'Punjabi'],
                'locations': ['Koramangala', 'Indiranagar'],
                'portfolio': [
                    {'type': 'image', 'url': '/images/culinary-sourdough.jpg', 'caption': 'Artisan Sourdough Table'},
                ],
                'rating': 4.92,
                'hosted': 62,
            },
            {
                'email': 'mira@eventhub.local',
                'name': 'Mira Subramanian',
                'title': 'Wellness Coach, Dance & Urban Ecologist',
                'expertise': 'Yoga, Bollywood Dance, Zumba & Gardening',
                'photo': '/images/yoga-sunrise.jpg',
                'skills': ['Yoga', 'Meditation', 'Bollywood Dance', 'Zumba', 'Gardening', 'Contemporary Dance'],
                'years': 9,
                'desc': 'Certified somatic movement educator and urban permaculture designer energizing rooftops with morning yoga and evening dance fitness.',
                'qualifications': ['500-HR RYT Ashtanga & Breathwork', 'M.Sc Urban Ecology'],
                'certifications': ['Licensed Zumba & Dance Fitness Instructor'],
                'levels': ['all_levels', 'beginner'],
                'languages': ['English', 'Tamil', 'Kannada'],
                'locations': ['Indiranagar', 'Koramangala', 'HSR Sector 2'],
                'portfolio': [
                    {'type': 'image', 'url': '/images/yoga-sunrise.jpg', 'caption': 'Blue Hour Rooftop Breathwork'},
                    {'type': 'image', 'url': '/images/botanical-terrace.jpg', 'caption': 'Terrarium Guild'},
                ],
                'rating': 4.98,
                'hosted': 109,
            },
            {
                'email': 'devon@eventhub.local',
                'name': 'Devon Fernandes',
                'title': 'AI Engineer & Acoustic Guitarist',
                'expertise': 'Python Programming, Artificial Intelligence, Guitar Lessons & Music Production',
                'photo': '/images/robotics-kids.jpg',
                'skills': ['Python Programming', 'Artificial Intelligence', 'Machine Learning', 'React.js', 'Guitar Lessons', 'Music Production'],
                'years': 10,
                'desc': 'Senior ML architect by day and session guitarist by night—teaching practical Python/AI cohorts and acoustic guitar circles for neighbors.',
                'qualifications': ['M.Tech Computer Science, IIIT-B', 'Grade 8 Acoustic Guitar, Trinity College London'],
                'certifications': ['AWS Certified Machine Learning Specialty'],
                'levels': ['beginner', 'intermediate', 'advanced'],
                'languages': ['English', 'Konkani', 'Hindi'],
                'locations': ['Sadashivanagar', 'Indiranagar', 'HSR Sector 2'],
                'portfolio': [
                    {'type': 'image', 'url': '/images/robotics-kids.jpg', 'caption': 'Evening AI & Robotics Lab'},
                    {'type': 'image', 'url': '/images/sound-music.jpg', 'caption': 'Acoustic & Synth Salon'},
                ],
                'rating': 4.94,
                'hosted': 58,
            },
            {
                'email': 'meera.rao@eventhub.local',
                'name': 'Meera Krishnan',
                'title': 'Executive Communication & Finance Mentor',
                'expertise': 'Public Speaking, Financial Literacy & Interview Preparation',
                'photo': '/images/hero-workshop.jpg',
                'skills': ['Public Speaking', 'English Communication', 'Financial Literacy', 'Interview Preparation', 'Career Development'],
                'years': 12,
                'desc': 'Leadership coach and former wealth strategist helping professionals and teens master confident speaking, career clarity, and personal finance.',
                'qualifications': ['MBA Finance, IIM Bangalore', 'Toastmasters Distinguished Speaker'],
                'certifications': ['SEBI Registered Investment Educator'],
                'levels': ['beginner', 'intermediate', 'advanced'],
                'languages': ['English', 'Kannada', 'Hindi'],
                'locations': ['Indiranagar', 'HSR Sector 2', 'Koramangala'],
                'portfolio': [
                    {'type': 'image', 'url': '/images/hero-workshop.jpg', 'caption': 'Neighborhood Leadership Circle'},
                ],
                'rating': 4.91,
                'hosted': 41,
            },
        ]

        provider_profiles = {}
        for spec in providers_spec:
            u, _ = User.objects.get_or_create(
                email=spec['email'],
                defaults={
                    'full_name': spec['name'],
                    'role': 'provider',
                    'is_email_verified': True,
                    'account_status': 'active',
                },
            )
            u.set_password('EventHubProvider123!')
            u.save()
            prof, _ = SkillProvider.objects.update_or_create(
                user=u,
                defaults={
                    'professional_title': spec['title'],
                    'profile_photo_url': spec['photo'],
                    'expertise': spec['expertise'],
                    'skills': spec['skills'],
                    'experience_years': spec['years'],
                    'description': spec['desc'],
                    'qualifications': spec['qualifications'],
                    'certifications': spec['certifications'],
                    'teaching_levels': spec['levels'],
                    'languages_spoken': spec['languages'],
                    'preferred_locations': spec['locations'],
                    'portfolio_items': spec['portfolio'],
                    'available_schedules': ['Weekdays 6–9 PM', 'Weekends 9 AM–6 PM'],
                    'verification_status': 'verified',
                    'rating': spec['rating'],
                    'sessions_hosted': spec['hosted'],
                },
            )
            provider_profiles[spec['email']] = prof

            for sk_name in spec['skills']:
                sk_obj = skills_map.get(sk_name)
                if sk_obj:
                    ProviderSkill.objects.update_or_create(
                        provider=prof,
                        skill=sk_obj,
                        defaults={
                            'teaching_level': spec['levels'][0],
                            'years_experience': max(2, spec['years'] - 2),
                        },
                    )

            ProviderAvailability.objects.get_or_create(
                provider=prof,
                day_of_week='Saturday',
                start_time=time(10, 0),
                end_time=time(13, 0),
                defaults={'preferred_society': societies['The Veranda Residences']},
            )
            ProviderAvailability.objects.get_or_create(
                provider=prof,
                day_of_week='Wednesday',
                start_time=time(18, 30),
                end_time=time(21, 0),
                defaults={'preferred_society': societies['Meridian Gardens']},
            )

        # 5. Seed Diverse Workshops, Recurring Classes & Courses across all 7 Categories
        base_day = date.today() + timedelta(days=2)
        events_spec = [
            {
                'title': 'Python & Applied AI Weekend Bootcamp',
                'subtitle': 'Build your first LLM-powered neighborhood assistant in Python',
                'description': 'Hands-on cohort covering Python fundamentals, prompt engineering, vector search, and building a clean web prototype together.',
                'category': 'Technology & Programming',
                'skill': 'Python Programming',
                'banner': '/images/robotics-kids.jpg',
                'provider': 'devon@eventhub.local',
                'society': 'Solstice Enclave',
                'venue': 'Timber Makerspace',
                'date': base_day,
                'start': time(10, 30),
                'end': time(13, 0),
                'duration': 150,
                'sessions': 4,
                'program_type': 'course',
                'format': 'group',
                'level': 'beginner',
                'age': 'adults',
                'cap': 16,
                'price': 1450,
                'status': 'approved',
                'objectives': ['Write clean Python scripts', 'Call modern AI APIs safely', 'Deploy a working capstone project'],
                'materials': ['Bring a laptop (Mac/Windows/Linux)', 'Starter notebook provided'],
                'highlights': ['4-week guided curriculum', 'Small 16-seat makerspace cohort', 'Completion certificate'],
                'tags': ['Python', 'AI Cohort', '4 Sessions'],
            },
            {
                'title': 'Acoustic Guitar & Vocal Circle',
                'subtitle': 'Master chord transitions, fingerpicking & campfire vocal harmony',
                'description': 'Relaxed weekly acoustic salon tailored for beginners and intermediate strummers inside the Solstice Acoustic Lounge.',
                'category': 'Music & Performing Arts',
                'skill': 'Guitar Lessons',
                'banner': '/images/sound-music.jpg',
                'provider': 'devon@eventhub.local',
                'society': 'Solstice Enclave',
                'venue': 'Acoustic Lounge',
                'date': base_day + timedelta(days=1),
                'start': time(19, 0),
                'end': time(20, 30),
                'duration': 90,
                'sessions': 4,
                'program_type': 'recurring_weekly',
                'format': 'group',
                'level': 'beginner',
                'age': 'all_ages',
                'cap': 12,
                'price': 850,
                'status': 'approved',
                'objectives': ['Play 8 essential open chords smoothly', 'Master 3 strumming grooves', 'Perform 2 acoustic songs together'],
                'materials': ['Bring an acoustic guitar (4 loaners available)'],
                'highlights': ['Weekly evening jam', 'Chord sheets & backing tracks', 'Zero prior theory needed'],
                'tags': ['Guitar', 'Weekly Class', 'Beginner Friendly'],
            },
            {
                'title': 'Watercolour Botanical & Courtyard Sketching',
                'subtitle': 'Transparent pigment washes & expressive ink linework outdoors',
                'description': 'Slow down your weekend morning painting tropical foliage and architectural arches with 300gsm cotton paper.',
                'category': 'Art & Creativity',
                'skill': 'Watercolour Painting',
                'banner': '/images/design-sketch.jpg',
                'provider': 'anya@eventhub.local',
                'society': 'Atelier Heights',
                'venue': 'Banyan Amphitheatre',
                'date': base_day + timedelta(days=2),
                'start': time(16, 30),
                'end': time(18, 30),
                'duration': 120,
                'sessions': 1,
                'program_type': 'one_time',
                'format': 'group',
                'level': 'all_levels',
                'age': 'all_ages',
                'cap': 20,
                'price': 680,
                'status': 'approved',
                'objectives': ['Control wet-on-wet pigment blooms', 'Layer botanical shadow tones', 'Complete two framed courtyard studies'],
                'materials': ['300gsm sketchbook & Winsor pigments included'],
                'highlights': ['All art materials included', 'Golden hour outdoor studio', 'Artisan filter coffee'],
                'tags': ['Watercolour', 'Materials Included', 'Outdoor'],
            },
            {
                'title': 'Twilight Stoneware Pottery Salon',
                'subtitle': 'Shape raw terracotta on individual tabletop pottery wheels',
                'description': 'An intimate evening wheel-throwing workshop where every neighbor crafts two stoneware vessels fired with natural ash glazes.',
                'category': 'Art & Creativity',
                'skill': 'Pottery',
                'banner': '/images/pottery-session.jpg',
                'provider': 'anya@eventhub.local',
                'society': 'The Veranda Residences',
                'venue': 'Glasshouse Pavilion',
                'date': base_day + timedelta(days=3),
                'start': time(18, 30),
                'end': time(21, 0),
                'duration': 150,
                'sessions': 1,
                'program_type': 'one_time',
                'format': 'group',
                'level': 'beginner',
                'age': 'adults',
                'cap': 14,
                'price': 950,
                'status': 'approved',
                'objectives': ['Center stoneware clay on the wheel', 'Throw two functional bowls or tumblers'],
                'materials': ['Personal wheel, clay, and kiln firing included'],
                'highlights': ['Individual tabletop wheel', 'Kiln firing included', 'Tea & vinyl ambient'],
                'tags': ['Pottery', 'Evening Salon', 'Beginner'],
            },
            {
                'title': 'Bollywood & Contemporary Fusion Choreography',
                'subtitle': 'High-energy rhythm conditioning and expressive weekend choreography',
                'description': 'Learn dynamic Bollywood-contemporary combinations in a welcoming, judgment-free rooftop movement session.',
                'category': 'Dance & Movement',
                'skill': 'Bollywood Dance',
                'banner': '/images/yoga-sunrise.jpg',
                'provider': 'mira@eventhub.local',
                'society': 'The Veranda Residences',
                'venue': 'Rooftop Deck 04',
                'date': base_day + timedelta(days=4),
                'start': time(18, 0),
                'end': time(19, 15),
                'duration': 75,
                'sessions': 4,
                'program_type': 'recurring_weekly',
                'format': 'group',
                'level': 'all_levels',
                'age': 'all_ages',
                'cap': 24,
                'price': 550,
                'status': 'approved',
                'objectives': ['Build rhythm coordination', 'Learn a full 60-second showcase routine'],
                'materials': ['Comfortable sneakers and water bottle'],
                'highlights': ['Weekly recurring energy', 'All fitness levels welcome'],
                'tags': ['Bollywood', 'Dance', 'Weekly'],
            },
            {
                'title': 'Sunrise Ashtanga Yoga & Breathwork',
                'subtitle': 'Free community sunrise flow overlooking the neighborhood skyline',
                'description': 'Complimentary morning breathwork and spinal mobility ritual hosted every week for society residents.',
                'category': 'Fitness & Wellness',
                'skill': 'Yoga',
                'banner': '/images/yoga-sunrise.jpg',
                'provider': 'mira@eventhub.local',
                'society': 'The Veranda Residences',
                'venue': 'Rooftop Deck 04',
                'date': base_day + timedelta(days=5),
                'start': time(6, 30),
                'end': time(7, 30),
                'duration': 60,
                'sessions': 1,
                'program_type': 'one_time',
                'format': 'group',
                'level': 'beginner',
                'age': 'all_ages',
                'cap': 26,
                'price': 0,
                'status': 'approved',
                'objectives': ['Practice nasal cadence breathing', 'Release upper-back desk tension'],
                'materials': ['Cork yoga mats provided on deck'],
                'highlights': ['Free community session', 'Herbal ginger tonic included'],
                'tags': ['Free', 'Morning Yoga', 'Wellness'],
            },
            {
                'title': 'Artisan Sourdough & Regional Hearth Lab',
                'subtitle': 'Wild levain baking, blistered crusts & cultured herb butters',
                'description': 'Bake alongside neighbors in the Meridian Communal Kitchen and take home a 12-year heritage wild starter jar.',
                'category': 'Cooking & Lifestyle',
                'skill': 'Baking',
                'banner': '/images/culinary-sourdough.jpg',
                'provider': 'kabir@eventhub.local',
                'society': 'Meridian Gardens',
                'venue': 'Communal Kitchen',
                'date': base_day + timedelta(days=6),
                'start': time(16, 0),
                'end': time(19, 0),
                'duration': 180,
                'sessions': 1,
                'program_type': 'one_time',
                'format': 'group',
                'level': 'intermediate',
                'age': 'adults',
                'cap': 12,
                'price': 1250,
                'status': 'approved',
                'objectives': ['Master 78% hydration folding', 'Score and bake a crisp country boule'],
                'materials': ['Aprons, organic flour & starter jar included'],
                'highlights': ['Take-home heritage starter', 'Long-table tasting'],
                'tags': ['Sourdough', 'Baking', 'Tasting'],
            },
            {
                'title': 'Public Speaking & Financial Literacy Clinic',
                'subtitle': '1-on-1 & small-cohort coaching for confident leadership and money clarity',
                'description': 'Practical evening clinic combining persuasive storytelling structure with personal asset allocation frameworks.',
                'category': 'Academic & Professional Development',
                'skill': 'Public Speaking',
                'banner': '/images/hero-workshop.jpg',
                'provider': 'meera.rao@eventhub.local',
                'society': 'Atelier Heights',
                'venue': 'Sky Conservatory',
                'date': base_day + timedelta(days=7),
                'start': time(18, 30),
                'end': time(20, 0),
                'duration': 90,
                'sessions': 2,
                'program_type': 'multi_day',
                'format': 'individual',
                'level': 'intermediate',
                'age': 'adults',
                'cap': 8,
                'price': 790,
                'status': 'approved',
                'objectives': ['Deliver a 3-minute executive pitch', 'Build a personal SIP & emergency budget blueprint'],
                'materials': ['Printed workbook included'],
                'highlights': ['1-on-1 mentor feedback', '2-day intensive'],
                'tags': ['1-on-1 Coaching', 'Career', 'Finance'],
            },
            {
                'title': 'Applied Machine Learning & Robotics Tinkering',
                'subtitle': 'Build gesture-controlled lamps with Python & ESP32 sensors',
                'description': 'Interactive parent-and-teen hardware & ML lab pending final makerspace sign-off.',
                'category': 'Technology & Programming',
                'skill': 'Artificial Intelligence',
                'banner': '/images/robotics-kids.jpg',
                'provider': 'devon@eventhub.local',
                'society': 'Solstice Enclave',
                'venue': 'Timber Makerspace',
                'date': base_day + timedelta(days=9),
                'start': time(17, 0),
                'end': time(19, 30),
                'duration': 150,
                'sessions': 1,
                'program_type': 'one_time',
                'format': 'group',
                'level': 'intermediate',
                'age': 'teens',
                'cap': 14,
                'price': 1350,
                'status': 'pending',
                'objectives': ['Train a tiny gesture classifier', 'Wire capacitive LEDs safely'],
                'materials': ['ESP32 hardware kit included'],
                'highlights': ['Hardware kit included', 'Teen & parent friendly'],
                'tags': ['AI', 'Robotics', 'Makerspace'],
            },
            {
                'title': 'Natural Indigo Shibori & Craft Making',
                'subtitle': 'Completed heritage textile workshop in the glasshouse courtyard',
                'description': 'Completed neighborhood textile salon exploring organic indigo vats and folded shibori patterns.',
                'category': 'Art & Creativity',
                'skill': 'Craft Making',
                'banner': '/images/hero-workshop.jpg',
                'provider': 'anya@eventhub.local',
                'society': 'The Veranda Residences',
                'venue': 'Glasshouse Pavilion',
                'date': date.today() - timedelta(days=10),
                'start': time(17, 0),
                'end': time(19, 30),
                'duration': 150,
                'sessions': 1,
                'program_type': 'one_time',
                'format': 'group',
                'level': 'beginner',
                'age': 'all_ages',
                'cap': 14,
                'price': 850,
                'status': 'completed',
                'objectives': ['Fold 4 traditional shibori patterns', 'Dip-dye organic cotton'],
                'materials': ['Organic scarf & indigo vat included'],
                'highlights': ['Completed salon'],
                'tags': ['Completed', 'Craft'],
            },
        ]

        created_events = {}
        for spec in events_spec:
            ev, _ = Event.objects.update_or_create(
                title=spec['title'],
                society=societies[spec['society']],
                defaults={
                    'subtitle': spec['subtitle'],
                    'description': spec['description'],
                    'category': spec['category'],
                    'skill_category': categories_map[spec['category']],
                    'skill': skills_map.get(spec['skill']),
                    'banner_url': spec['banner'],
                    'provider': provider_profiles[spec['provider']],
                    'venue': venues[(spec['society'], spec['venue'])],
                    'event_date': spec['date'],
                    'start_time': spec['start'],
                    'end_time': spec['end'],
                    'duration_minutes': spec['duration'],
                    'total_sessions': spec['sessions'],
                    'program_type': spec['program_type'],
                    'learning_format': spec['format'],
                    'skill_level': spec['level'],
                    'age_group': spec['age'],
                    'max_participants': spec['cap'],
                    'price': spec['price'],
                    'approval_status': spec['status'],
                    'learning_objectives': spec['objectives'],
                    'required_materials': spec['materials'],
                    'highlights': spec['highlights'],
                    'tags': spec['tags'],
                },
            )
            created_events[spec['title']] = ev

            if not hasattr(ev, 'learning_program'):
                LearningProgram.objects.create(
                    event=ev,
                    recurrence_pattern=spec['program_type'].replace('_', ' ').title(),
                    syllabus_summary=spec['description'],
                    certificate_included=spec['sessions'] >= 4,
                )
            if ev.class_sessions.count() == 0:
                step = 7 if spec['program_type'] == 'recurring_weekly' else 1
                for i in range(spec['sessions']):
                    ClassSession.objects.create(
                        event=ev,
                        session_number=i + 1,
                        topic=f'{ev.title} — Session {i + 1}',
                        session_date=spec['date'] + timedelta(days=i * step),
                        start_time=spec['start'],
                        end_time=spec['end'],
                    )
            if ev.materials.count() == 0:
                for mat in spec['materials']:
                    WorkshopMaterial.objects.create(event=ev, name=mat, provided_by_instructor=True)

        # 6. Seed Registrations, Counts, Reviews & Notifications
        reg_pairs = [
            ('Twilight Stoneware Pottery Salon', resident_user, 'Veranda B-402', 'registered'),
            ('Sunrise Ashtanga Yoga & Breathwork', resident_user, 'Veranda B-402', 'registered'),
            ('Natural Indigo Shibori & Craft Making', resident_user, 'Veranda B-402', 'attended'),
            ('Python & Applied AI Weekend Bootcamp', resident_two, 'Meridian A-704', 'registered'),
            ('Artisan Sourdough & Regional Hearth Lab', resident_two, 'Meridian A-704', 'registered'),
        ]
        for ev_title, res_user, unit, att_status in reg_pairs:
            ev = created_events[ev_title]
            Registration.objects.get_or_create(
                event=ev,
                resident=res_user,
                defaults={
                    'apartment_unit': unit,
                    'registration_status': 'confirmed',
                    'attendance_status': att_status,
                },
            )

        for ev in created_events.values():
            confirmed_count = Registration.objects.filter(
                event=ev, registration_status='confirmed'
            ).count()
            if ev.current_registrations != confirmed_count:
                ev.current_registrations = confirmed_count
                ev.save(update_fields=['current_registrations'])

        Review.objects.get_or_create(
            event=created_events['Natural Indigo Shibori & Craft Making'],
            resident=resident_user,
            defaults={
                'rating': 5,
                'feedback': 'Warm atmosphere, thoughtful pacing, and meeting neighbors made the evening unforgettable.',
            },
        )

        if Notification.objects.count() == 0:
            Notification.objects.create(
                user=admin_user,
                title='New Proposal Submitted',
                message='Devon Fernandes requested Timber Makerspace for Applied Machine Learning & Robotics.',
                notification_type='request',
            )
            Notification.objects.create(
                user=resident_user,
                title='Upcoming Salon Pass Ready',
                message='Twilight Stoneware Pottery Salon starts soon at Glasshouse Pavilion.',
                notification_type='reminder',
            )

        self.stdout.write(
            self.style.SUCCESS(
                f'Seeded {SkillCategory.objects.count()} categories, {Skill.objects.count()} skills, and {Event.objects.count()} workshops.'
            )
        )
