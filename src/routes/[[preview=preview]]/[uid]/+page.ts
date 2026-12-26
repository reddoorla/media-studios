import { frozenMarkup } from "$lib/frozen-page/markup";

export const load = async ({ data, params }) => ({ ...data, ...(await frozenMarkup(params.uid)) });
