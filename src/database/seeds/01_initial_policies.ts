import type { Knex } from 'knex';

export async function seed(knex: Knex): Promise<void> {
  // Deletes ALL existing entries
  await knex('user_agreements').del();
  await knex('policies').del();

  // Inserts seed entries
  await knex('policies').insert([
    {
      slug: 'terms_of_service',
      title: 'Terms of Service',
      version: '2.0',
      file_path: 'docs/legal/TERMS_OF_SERVICE.md',
      policy_scope: 'GLOBAL_REQUIRED',
      is_active: true,
    },
    {
      slug: 'privacy_policy',
      title: 'Privacy Policy',
      version: '2.0',
      file_path: 'docs/legal/PRIVACY_POLICY.md',
      policy_scope: 'GLOBAL_REQUIRED',
      is_active: true,
    },
    {
      slug: 'community_guidelines',
      title: 'Community Guidelines',
      version: '2.0',
      file_path: 'docs/legal/COMMUNITY_GUIDELINES.md',
      policy_scope: 'GLOBAL_REQUIRED',
      is_active: true,
    },
    {
      slug: 'cookie_policy',
      title: 'Cookie Policy',
      version: '2.0',
      file_path: 'docs/legal/COOKIE_POLICY.md',
      policy_scope: 'GLOBAL_OPTIONAL',
      is_active: true,
    },
    {
      slug: 'safety_guidelines',
      title: 'Safety Guidelines',
      version: '1.0',
      file_path: 'docs/legal/SAFETY_GUIDELINES.md',
      policy_scope: 'GLOBAL_OPTIONAL',
      is_active: true,
    },
  ]);
}
