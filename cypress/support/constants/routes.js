// Rotas do we-party-web-app usadas pelos testes. Centralizadas aqui para
// nunca repetir uma string de rota solta em spec/page object.
export const ROUTES = {
  HOME: '/',
  LOGIN: '/login',
  SIGNUP: '/signup',
  CONFIRM_EMAIL: '/confirm-email',
  INTEREST: '/interest',
  ADD_FRIENDS: '/add-friends',
  CONGRATULATIONS: '/congratulations',
  FEED: '/feed',
  EVENT: '/event',
  EXPLORE: '/explore',
  UPDATES: '/updates',
  PROFILE: '/profile',
  INTEREST_PREFIX: '/interests/',
  REQUEST_PASSWORD: '/request-password',
  RESET_PASSWORD: '/reset-password',
  VERIFY_PIN: '/verify-pin',
}

// Rotas do we-party-cms (espaço do produtor/admin), relativas ao `cmsUrl`.
export const CMS_ROUTES = {
  LOGIN: '/login',
  ADMIN_REPORTS: '/cms/admin/reports',
  NEW_EVENT: '/cms/producer/new-event',
}

// Rotas adicionais do CMS (WEPARTY-232 — novo layout).
Object.assign(CMS_ROUTES, {
  HOME: '/cms/home',
  MY_EVENTS: '/cms/producer/my-events',
  EDIT_EVENT: '/cms/producer/edit-event',
  ADMIN_USERS: '/cms/admin/users',
  EDIT_EVENT: '/cms/producer/edit-event',
})
