// Types inferred from Zod. Import from here when you only need types.
export type {
  Pagination,
  PaginatedMeta,
  ApiError,
} from '../schemas/common.js';

export type {
  UserRole,
  User,
  LoginInput,
  LoginResponse,
  MeResponse,
} from '../schemas/auth.js';

export type {
  Artwork,
  CreateArtworkInput,
  UpdateArtworkInput,
  ArtworkListQuery,
} from '../schemas/artwork.js';

export type {
  Track,
  MusicRelease,
  CreateMusicReleaseInput,
  UpdateMusicReleaseInput,
  MusicListQuery,
} from '../schemas/music.js';

export type {
  Collection,
  CreateCollectionInput,
  UpdateCollectionInput,
} from '../schemas/collection.js';

export type {
  Product,
  ProductVariant,
  OrderStatus,
  OrderItem,
  Order,
} from '../schemas/commerce.js';

export type {
  SubscribeNewsletterInput,
  NewsletterSubscriber,
} from '../schemas/newsletter.js';

export type {
  CreateContactMessageInput,
  ContactMessage,
} from '../schemas/contact.js';

export type {
  HealthResponse,
  DbHealthResponse,
} from '../schemas/health.js';