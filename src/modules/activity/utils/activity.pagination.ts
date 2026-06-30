import { Knex } from 'knex';

const applyDefaultKeysetPagination = (query: Knex.QueryBuilder, cursorComponents: string[]) => {
  if (cursorComponents.length !== 4) return;
  const isUrgent = cursorComponents[1] === 'true';
  const startTime = new Date(cursorComponents[2]);
  const id = cursorComponents[3];

  query.where(function () {
    this.where('activities.is_urgent', '<', isUrgent)
      .orWhere(function () {
        this.where('activities.is_urgent', '=', isUrgent).where(
          'activities.start_time',
          '>',
          startTime,
        );
      })
      .orWhere(function () {
        this.where('activities.is_urgent', '=', isUrgent)
          .where('activities.start_time', '=', startTime)
          .where('activities.id', '>', id);
      });
  });
};

const applyTrendingKeysetPagination = (query: Knex.QueryBuilder, cursorComponents: string[]) => {
  if (cursorComponents.length !== 5) return;
  const isUrgent = cursorComponents[1] === 'true';
  const approvedCount = parseInt(cursorComponents[2]);
  const createdAt = new Date(cursorComponents[3]);
  const id = cursorComponents[4];

  query.where(function () {
    this.where('activities.is_urgent', '<', isUrgent)
      .orWhere(function () {
        this.where('activities.is_urgent', '=', isUrgent).where(
          'activities.approved_count',
          '<',
          approvedCount,
        );
      })
      .orWhere(function () {
        this.where('activities.is_urgent', '=', isUrgent)
          .where('activities.approved_count', '=', approvedCount)
          .where('activities.created_at', '<', createdAt);
      })
      .orWhere(function () {
        this.where('activities.is_urgent', '=', isUrgent)
          .where('activities.approved_count', '=', approvedCount)
          .where('activities.created_at', '=', createdAt)
          .where('activities.id', '>', id);
      });
  });
};

const applyNewestKeysetPagination = (query: Knex.QueryBuilder, cursorComponents: string[]) => {
  if (cursorComponents.length !== 3) return;
  const createdAt = new Date(cursorComponents[1]);
  const id = cursorComponents[2];

  query.where(function () {
    this.where('activities.created_at', '<', createdAt).orWhere(function () {
      this.where('activities.created_at', '=', createdAt).where('activities.id', '>', id);
    });
  });
};

const applyPopularKeysetPagination = (query: Knex.QueryBuilder, cursorComponents: string[]) => {
  if (cursorComponents.length !== 3) return;
  const approvedCount = parseInt(cursorComponents[1]);
  const id = cursorComponents[2];

  query.where(function () {
    this.where('activities.approved_count', '<', approvedCount).orWhere(function () {
      this.where('activities.approved_count', '=', approvedCount).where('activities.id', '>', id);
    });
  });
};

export const applyKeysetPagination = (query: Knex.QueryBuilder, encodedCursor: string) => {
  const cursorComponents = encodedCursor.split('|');
  const type = cursorComponents[0];

  if (type === 'default') {
    applyDefaultKeysetPagination(query, cursorComponents);
  } else if (type === 'trending') {
    applyTrendingKeysetPagination(query, cursorComponents);
  } else if (type === 'newest') {
    applyNewestKeysetPagination(query, cursorComponents);
  } else if (type === 'popular') {
    applyPopularKeysetPagination(query, cursorComponents);
  }
};
