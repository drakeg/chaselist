// The tables and SQL functions the browser may reach through /api. The database still
// checks grants and row-level security on every request.
export default {
  name: 'ChaseList',
  tables: ['profiles', 'firms', 'clients', 'checklist_items', 'registrations', 'reminder_log', 'leads', 'page_views', 'removal_requests'],
  functions: ['admin_exists', 'admin_users', 'admin_set_disabled', 'admin_stats', 'admin_handle_removal'],
}
