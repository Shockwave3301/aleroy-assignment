import { useCallback, useEffect, useRef, useState } from "react";
import { listKeys } from "@/api/keys";
import type { ApiKey } from "@/api/types";
import { errorMessage } from "@/lib/error-messages";

export type KeysState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | {
      status: "ready";
      /** The search these rows belong to. A newer search may still be loading. */
      search: string;
      items: ApiKey[];
      nextCursor: string | null;
      loadingMore: boolean;
      /** Why the last "Load more" failed. The loaded rows stay. */
      loadMoreError: string | null;
    };

/** Appends a page, minus keys already shown: a key created meanwhile shifts the API's pages, so a row can repeat. */
export function appendNewKeys(shown: ApiKey[], page: ApiKey[]): ApiKey[] {
  const shownIds = new Set(shown.map((key) => key.id));
  return [...shown, ...page.filter((key) => !shownIds.has(key.id))];
}

export function useKeys(search: string) {
  const [state, setState] = useState<KeysState>({ status: "loading" });
  const [reloadCount, setReloadCount] = useState(0);
  // Shared with "Load more", so a new search or reload aborts its page too.
  const listController = useRef(new AbortController());

  useEffect(() => {
    const controller = new AbortController();
    listController.current = controller;
    // An abort while reading the body resolves with `null` (`request()`), so check `aborted`, not only rejections.
    listKeys({ search }, controller.signal)
      .then((page) => {
        if (controller.signal.aborted) return;
        setState({
          status: "ready",
          search,
          items: page.items,
          nextCursor: page.next_cursor,
          loadingMore: false,
          loadMoreError: null,
        });
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setState({ status: "error", message: errorMessage(error) });
      });
    return () => controller.abort();
  }, [search, reloadCount]);

  const reload = useCallback(() => {
    setState({ status: "loading" });
    setReloadCount((count) => count + 1);
  }, []);

  const loadMore = useCallback(() => {
    // The cursor belongs to the rows on screen. While a newer search loads, it would mix the two searches.
    if (state.status !== "ready" || !state.nextCursor || state.loadingMore || state.search !== search) return;
    const { signal } = listController.current;
    setState({ ...state, loadingMore: true, loadMoreError: null });
    listKeys({ search, cursor: state.nextCursor }, signal)
      .then((page) => {
        if (signal.aborted) return;
        setState((current) =>
          current.status === "ready"
            ? {
                ...current,
                items: appendNewKeys(current.items, page.items),
                nextCursor: page.next_cursor,
                loadingMore: false,
              }
            : current,
        );
      })
      .catch((error: unknown) => {
        if (signal.aborted) return;
        setState((current) =>
          current.status === "ready"
            ? { ...current, loadingMore: false, loadMoreError: errorMessage(error) }
            : current,
        );
      });
  }, [search, state]);

  /** Puts a changed key back into the list without loading the list again. */
  const replaceKey = useCallback((key: ApiKey) => {
    setState((current) =>
      current.status === "ready"
        ? { ...current, items: current.items.map((item) => (item.id === key.id ? key : item)) }
        : current,
    );
  }, []);

  return { state, reload, loadMore, replaceKey };
}
