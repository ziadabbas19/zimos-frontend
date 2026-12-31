import { createContext, useContext } from "react";
import { apiClient } from "@/lib/apiClient";
import { useAsync } from "@/lib/useAsync";

/** The store's own product pictures and colour, for the library's drawings and what it adds. */
export interface StoreGoods {
  pictures: readonly string[];
  /** The store's main colour as the editor has it now; undefined draws in the dashboard's own. */
  accent?: string;
  /** The language the store is written in, for the pictures; undefined takes the editor's own. */
  language?: "ar" | "en";
}

const NONE: StoreGoods = { pictures: [] };
export const StoreGoodsContext = createContext<StoreGoods>(NONE);
export const useStoreGoods = () => useContext(StoreGoodsContext);

const HOW_MANY = 12;

/** One picture of each of the store's newest products, asked for when the library first opens. */
export function useStorePictures(workspaceId: string, wanted: boolean): readonly string[] {
  const { data } = useAsync<string[]>(async () => {
    if (!wanted || !workspaceId) return [];
    const { products } = await apiClient.listProducts(workspaceId, { limit: HOW_MANY, status: "active" });
    return products.flatMap((product) => product.media?.find((media) => media.mimeType?.startsWith("image/"))?.url ?? []);
  }, [workspaceId, wanted]);
  return data ?? NONE.pictures;
}
