/**
 * Noms courts des types de l'API v2. Ils renvoient à `schema.d.ts`, généré depuis la spec OpenAPI de colocapi-v2 :
 * ne pas modifier `schema.d.ts` à la main, le régénérer avec `npm run generate-api-types` (voir README).
 */
import type { components } from "#/api/schema";

type Schemas = components["schemas"];

// Réponses
export type Roommate = Schemas["Roommate"];
export type Task = Schemas["Task"];
export type Recurrence = Task["recurrence"];
export type ProductCategory = Schemas["ProductCategory"];
export type Product = Schemas["Product"];
export type Consumption = Schemas["Consumption"];
export type Receipt = Schemas["Receipt"];
export type ReceiptPage = Schemas["PageResponseReceipt"];
export type Reminder = Schemas["Reminder"];
/** Erreur au format Problem Details (RFC 9457) ; `type` vaut `urn:coloc:problem:<code>`. */
export type Problem = Schemas["Problem"];
export type VapidPublicKey = Schemas["VapidPublicKey"];
export type NotificationSubscription = Schemas["NotificationSubscription"];

// Requêtes
export type CreateAccess = Schemas["CreateAccess"];
export type UpdateTask = Schemas["UpdateTask"];
export type TaskDefinition = Schemas["TaskDefinition"];
export type CreateProduct = Schemas["CreateProduct"];
export type UpdateProduct = Schemas["UpdateProduct"];
export type CreateConsumption = Schemas["CreateConsumption"];
export type CreateProductCategory = Schemas["CreateProductCategory"];
export type UpdateProductCategory = Schemas["UpdateProductCategory"];
export type UpdateReceipt = Schemas["UpdateReceipt"];
export type CreateReminder = Schemas["CreateReminder"];
export type UpdateReminder = Schemas["UpdateReminder"];
export type CreateRoommate = Schemas["CreateRoommate"];
export type UpdateRoommate = Schemas["UpdateRoommate"];
export type CreatePushSubscription = Schemas["CreatePushSubscription"];
export type TestPushSubscription = Schemas["TestPushSubscription"];
