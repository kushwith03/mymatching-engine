import 'dotenv/config';
import { connectPostgres } from './src/database/postgres.js';
import { connectRedis } from './src/database/redis.js';
import db from './src/database/knex.js';
import * as activityService from './src/modules/activity/activity.service.js';
import * as participationService from './src/modules/participation/participation.service.js';

const run = async () => {
  try {
    console.log('Connecting to databases...');
    await connectPostgres();
    await connectRedis();

    console.log('Creating test users for verification flow...');
    const hostUsername = `host_${Date.now()}`;
    const participantUsername = `participant_${Date.now()}`;

    const hostIds = await db('users')
      .insert({
        username: hostUsername,
        display_name: 'Test Host',
        primary_email: `${hostUsername}@example.com`,
        phone_number: `+910000${Date.now().toString().slice(-6)}`,
        identity_tier: 2,
        reliability_score: 4.95
      })
      .returning('id');
    const hostId = hostIds[0].id;

    const participantIds = await db('users')
      .insert({
        username: participantUsername,
        display_name: 'Test Participant',
        primary_email: `${participantUsername}@example.com`,
        phone_number: `+911111${Date.now().toString().slice(-6)}`,
        identity_tier: 1,
        reliability_score: 4.80
      })
      .returning('id');
    const participantId = participantIds[0].id;

    const categories = ['SPORTS', 'SOCIAL', 'PARTY', 'ENTERTAINMENT', 'TRAVEL', 'LIFESTYLE'];
    const titles = [
      'Morning Badminton Match', 'Weekend Tech Meetup', 'House Party in Indiranagar',
      'Movie Night: Interstellar', 'Coorg Weekend Trip', 'Pottery Workshop for Beginners',
      'Sunday Morning Football', 'Startup Founders Mix', 'Techno Night at Kora',
      'Standup Comedy Open Mic', 'Nandi Hills Bike Ride', 'Yoga & Meditation Session',
      'Cricket Turf Booking', 'Board Games Cafe Meet', 'Rooftop Sundowner',
      'Live Music Gig', 'Gokarna Beach Trek', 'Salsa Dance Class',
      'Table Tennis Singles', 'Language Exchange Meetup', 'BYOB House Jam',
      'Anime Screening', 'Hampi Heritage Tour', 'Photography Walk in Cubbon',
      'Basketball Pickup Game'
    ];
    const subCategories = ['Badminton', 'Networking', 'House Party', 'Movies', 'Trekking', 'Art', 'Football', 'Business', 'Nightlife', 'Comedy', 'Road Trip', 'Wellness', 'Cricket', 'Board Games', 'Clubbing', 'Live Music', 'Trekking', 'Dance', 'Table Tennis', 'Language', 'Jamming', 'Anime', 'Heritage', 'Photography', 'Basketball'];

    console.log('Generating 25 realistic test activities covering all categories...');
    for (let i = 0; i < 25; i++) {
      const cat = categories[i % categories.length];
      await activityService.create({
        host_id: hostId,
        title: titles[i],
        description: `Join us for this amazing ${cat.toLowerCase()} event. Everyone is welcome to join and have a great time!`,
        category: cat as any,
        sub_category: subCategories[i],
        venue_name: `Venue ${i} Hub`,
        latitude: 12.9716 + (Math.random() * 0.1 - 0.05),
        longitude: 77.5946 + (Math.random() * 0.1 - 0.05),
        start_time: new Date(Date.now() + 86400000 * (Math.floor(Math.random() * 10) + 1)),
        end_time: new Date(Date.now() + 86400000 * (Math.floor(Math.random() * 10) + 1) + 7200000),
        max_participants: Math.floor(Math.random() * 15) + 2,
        is_beginner_friendly: Math.random() > 0.5,
        is_urgent: Math.random() > 0.8
      });
    }
    console.log('✅ 25 test activities successfully inserted into the database.');

    console.log('\n--- Verifying Complete User Flow (Creation -> Joining -> Approval) ---');
    
    // 1. Create a specific flow testing activity
    console.log('Step 1: Host creates a new activity...');
    const flowActivity = await activityService.create({
      host_id: hostId,
      title: 'Flow Verification Event',
      description: 'Testing the end-to-end request and approval flow.',
      category: 'SOCIAL',
      venue_name: 'Verification Hub',
      latitude: 12.9,
      longitude: 77.5,
      start_time: new Date(Date.now() + 1000000),
      end_time: new Date(Date.now() + 2000000),
      max_participants: 5
    });
    console.log(`✅ Activity created successfully! ID: ${flowActivity.id}`);

    // 2. Participant joins
    console.log('Step 2: Participant requests to join the activity...');
    const request = await participationService.createJoinRequest({
      activity_id: flowActivity.id,
      user_id: participantId
    });
    console.log(`✅ Join request created successfully! Status: ${request.status}`);

    // 3. Host approves
    console.log('Step 3: Host approves the join request...');
    const approval = await participationService.transitionStatus(request.id, 'APPROVED', hostId);
    console.log(`✅ Request approved successfully! Status: ${approval.status}`);

    console.log('\n🎉 ALL VERIFICATIONS PASSED SUCCESSFULLY!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Verification failed:', error);
    process.exit(1);
  }
};

run();
