import type { Knex } from 'knex';
import { faker } from '@faker-js/faker';
import { generatePastDate } from './seed_helpers.js';

export const generateCommunications = async (
  knex: Knex,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  clubs: any[],
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  chatRooms: any[],
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  activityRooms: any[],
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  chatMembers: any[],
) => {
  console.log('Generating Chat Messages & Feeds...');
  const chatMessagesToInsert = [];
  const feedPostsToInsert = [];

  const allRooms = [...chatRooms, ...activityRooms];
  for (const room of allRooms) {
    const members = chatMembers.filter((m) => m.room_id === room.id);
    if (members.length === 0) continue;

    const messageCount = faker.number.int({ min: 0, max: 5 });
    for (let j = 0; j < messageCount; j++) {
      const author = faker.helpers.arrayElement(members);
      chatMessagesToInsert.push({
        room_id: room.id,
        user_id: author.user_id,
        content: faker.lorem.sentence(),
        created_at: generatePastDate(0, 3),
      });
    }
  }

  const chunkSize = 1000;
  for (let i = 0; i < chatMessagesToInsert.length; i += chunkSize) {
    await knex('chat_messages').insert(chatMessagesToInsert.slice(i, i + chunkSize));
  }

  for (const club of clubs) {
    const postsCount = faker.number.int({ min: 2, max: 10 });
    for (let i = 0; i < postsCount; i++) {
      feedPostsToInsert.push({
        club_id: club.id,
        author_id: club.owner_id,
        content: faker.lorem.sentences(2),
        is_announcement: faker.datatype.boolean(),
        created_at: generatePastDate(0, 10),
      });
    }
  }
  await knex('club_feed_posts').insert(feedPostsToInsert);
};
