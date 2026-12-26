import { frozenMarkup } from "$lib/frozen-page/markup";

export const load = async ({ data }) => ({ ...data, ...(await frozenMarkup("home")) });
