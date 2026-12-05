import type { Access, FieldAccess } from 'payload'

/**
 * Who is who: `users` are the admins (owners and the developer); `customers` are
 * storefront shoppers. Local-API calls made by our own server code skip these
 * rules, so they exist to lock down the public REST API and the admin UI.
 */
export const isAdmin: Access = ({ req }) => req.user?.collection === 'users'
export const isAdminField: FieldAccess = ({ req }) => req.user?.collection === 'users'
export const anyone: Access = () => true

/** Public read of published things; admins see everything. */
export const publicIf =
  (where: Record<string, unknown>): Access =>
  ({ req }) =>
    req.user?.collection === 'users' ? true : (where as never)

/** Rules for data that only admins ever touch through the API. */
export const adminOnly = {
  read: isAdmin,
  create: isAdmin,
  update: isAdmin,
  delete: isAdmin,
} satisfies Record<string, Access>

/** Public can read; only admins can change. */
export const publicRead = {
  read: anyone,
  create: isAdmin,
  update: isAdmin,
  delete: isAdmin,
} satisfies Record<string, Access>
