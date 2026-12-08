/** Private bucket for the one product photo on a SKU. Path is `{sku id}.jpg`. */
export const SKU_PHOTO_BUCKET = "sku-photos";

const SKU_ID = /^[0-9a-f-]{36}$/i;

export function skuPhotoPath(id: string): string {
  if (!SKU_ID.test(id)) throw new Error("Unknown SKU.");
  return `${id}.jpg`;
}
