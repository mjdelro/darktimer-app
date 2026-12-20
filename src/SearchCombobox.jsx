import { createEffect, createMemo, createSignal, For, onCleanup, Show } from "solid-js";

const MAX_VISIBLE = 40;

export default function SearchCombobox(props) {
  const [query, setQuery] = createSignal("");
  const [isOpen, setIsOpen] = createSignal(false);
  const [showAll, setShowAll] = createSignal(false);
  const [activeIndex, setActiveIndex] = createSignal(0);

  let containerRef;
  let inputRef;
  let listRef;

  const listboxId = `${props.id}-listbox`;

  createEffect(() => {
    if (!isOpen()) setQuery(props.selectedLabel || "");
  });

  const indexed = createMemo(() =>
    (props.options || []).map((opt) => ({ ...opt, lower: opt.label.toLowerCase() }))
  );

  const filtered = createMemo(() => {
    if (!isOpen()) return [];
    const options = indexed();
    const q = query().trim().toLowerCase();
    if (!q) return options;
    const starts = [];
    const contains = [];
    for (let i = 0; i < options.length; i += 1) {
      const opt = options[i];
      if (opt.lower.startsWith(q)) starts.push(opt);
      else if (opt.lower.includes(q)) contains.push(opt);
    }
    return starts.length ? (contains.length ? starts.concat(contains) : starts) : contains;
  });

  const exactMatch = createMemo(() => {
    const q = query().trim().toLowerCase();
    return q ? indexed().find((opt) => opt.lower === q) || null : null;
  });

  const hiddenCount = createMemo(() => (showAll() ? 0 : Math.max(0, filtered().length - MAX_VISIBLE)));

  const displayItems = createMemo(() => {
    if (!isOpen()) return [];
    const all = filtered();
    const list = showAll() || all.length <= MAX_VISIBLE ? all : all.slice(0, MAX_VISIBLE);
    const trimmed = query().trim();
    if (props.allowCustom && trimmed && !exactMatch()) {
      return [...list, { key: "__custom_entry__", label: trimmed, isCustomEntry: true, badge: "Custom" }];
    }
    return list;
  });

  createEffect(() => {
    const len = displayItems().length;
    if (activeIndex() >= len) setActiveIndex(len > 0 ? 0 : -1);
  });

  createEffect(() => {
    if (!isOpen()) return;
    const onOutside = (e) => {
      if (containerRef && !containerRef.contains(e.target)) commitAndClose();
    };
    document.addEventListener("pointerdown", onOutside);
    onCleanup(() => document.removeEventListener("pointerdown", onOutside));
  });

  const activeOptionId = createMemo(() =>
    isOpen() && activeIndex() >= 0 && displayItems().length > 0 ? `${props.id}-opt-${activeIndex()}` : undefined
  );

  function moveActive(next) {
    setActiveIndex(next);
    listRef?.querySelector(`[data-option-index="${next}"]`)?.scrollIntoView?.({ block: "nearest" });
  }

  function closeList(restoreLabel = true) {
    setIsOpen(false);
    setShowAll(false);
    if (restoreLabel) setQuery(props.selectedLabel || "");
  }

  function selectItem(item) {
    if (!item) return;
    if (item.isCustomEntry) props.onSelectCustom?.(item.label);
    else props.onSelect?.(item.key);
    setQuery(item.label);
    setActiveIndex(0);
    closeList(false);
  }

  function commitAndClose() {
    if (!isOpen()) return;
    const trimmed = query().trim();
    if (!trimmed) {
      props.onClear?.();
      setQuery("");
      closeList(false);
      return;
    }
    const exact = exactMatch();
    if (exact) {
      props.onSelect?.(exact.key);
      setQuery(exact.label);
    } else if (props.allowCustom) {
      props.onSelectCustom?.(trimmed);
      setQuery(trimmed);
    } else {
      setQuery(props.selectedLabel || "");
    }
    closeList(false);
  }

  function handleKeyDown(e) {
    if (props.disabled) return;
    const items = displayItems();
    const open = isOpen();
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!open) { setIsOpen(true); setActiveIndex(0); }
      else if (items.length) moveActive((activeIndex() + 1) % items.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) { setIsOpen(true); setActiveIndex(Math.max(0, items.length - 1)); }
      else if (items.length) moveActive((activeIndex() - 1 + items.length) % items.length);
    } else if (e.key === "Home" && open && items.length) {
      e.preventDefault();
      moveActive(0);
    } else if (e.key === "End" && open && items.length) {
      e.preventDefault();
      moveActive(items.length - 1);
    } else if (e.key === "Enter" && open && items.length && activeIndex() >= 0) {
      e.preventDefault();
      selectItem(items[activeIndex()]);
    } else if (e.key === "Tab" && open) {
      commitAndClose();
    } else if (e.key === "Escape" && open) {
      e.preventDefault();
      closeList(true);
      inputRef?.focus();
    }
  }

  return (
    <div
      class="combobox"
      classList={{ "is-open": isOpen(), "is-disabled": Boolean(props.disabled) }}
      ref={containerRef}
      onFocusOut={(e) => { if (!containerRef?.contains(e.relatedTarget)) commitAndClose(); }}
    >
      <div class="combobox-input-wrap">
        <input
          ref={inputRef}
          id={props.id}
          type="text"
          role="combobox"
          autocomplete="off"
          autocorrect="off"
          autocapitalize="none"
          enterKeyHint="search"
          spellcheck={false}
          aria-autocomplete="list"
          aria-expanded={isOpen()}
          aria-controls={listboxId}
          aria-activedescendant={activeOptionId()}
          disabled={props.disabled}
          placeholder={props.placeholder}
          value={query()}
          onInput={(e) => {
            const val = e.currentTarget.value;
            setQuery(val);
            setShowAll(false);
            setIsOpen(true);
            setActiveIndex(0);
            if (!val.trim()) props.onClear?.();
          }}
          onFocus={(e) => {
            if (props.disabled) return;
            setShowAll(false);
            setIsOpen(true);
            setActiveIndex(0);
            if (e.currentTarget.value) e.currentTarget.select();
          }}
          onKeyDown={handleKeyDown}
        />
        <Show when={!props.disabled && query()}>
          <button
            type="button"
            class="combobox-clear"
            tabIndex="-1"
            aria-label={props.clearLabel || "Clear"}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              setQuery("");
              setShowAll(false);
              props.onClear?.();
              setIsOpen(true);
              setActiveIndex(0);
              inputRef?.focus();
            }}
          >×</button>
        </Show>
        <button
          type="button"
          class="combobox-toggle"
          tabIndex="-1"
          disabled={props.disabled}
          aria-label={isOpen() ? "Close options" : "Show options"}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            if (props.disabled) return;
            const next = !isOpen();
            setIsOpen(next);
            if (next) { setActiveIndex(0); inputRef?.focus(); }
          }}
        >▾</button>
      </div>

      <span class="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {isOpen() ? `${filtered().length} ${filtered().length === 1 ? "option" : "options"} available.` : ""}
      </span>

      <Show when={isOpen() && !props.disabled}>
        <ul ref={listRef} id={listboxId} class="combobox-listbox" role="listbox" tabIndex="-1" aria-label={props.listboxLabel || props.placeholder}>
          <Show when={displayItems().length > 0} fallback={<li class="combobox-empty" role="option" aria-disabled="true">No matches found</li>}>
            <For each={displayItems()}>
              {(item, idx) => (
                <li
                  id={`${props.id}-opt-${idx()}`}
                  data-option-index={idx()}
                  role="option"
                  aria-selected={props.selectedKey === item.key}
                  class="combobox-option"
                  classList={{ "is-active": idx() === activeIndex(), "is-selected": props.selectedKey === item.key, "is-custom": Boolean(item.isCustomEntry) }}
                  onMouseDown={(e) => { e.preventDefault(); selectItem(item); }}
                  onPointerEnter={(e) => { if (e.pointerType === "mouse") setActiveIndex(idx()); }}
                >
                  <span class="combobox-option-label">{item.isCustomEntry ? `Use custom: "${item.label}"` : item.label}</span>
                  <span class="combobox-option-meta">
                    <Show when={item.meta}><span class="combobox-meta-text">{item.meta}</span></Show>
                    <Show when={item.badge}><span class="combobox-badge" classList={{ "is-verified": item.badge === "Verified" }}>{item.badge}</span></Show>
                  </span>
                </li>
              )}
            </For>
            <Show when={hiddenCount() > 0}>
              <li class="combobox-more" role="presentation">
                <span>
                  {query().trim()
                    ? `Showing ${MAX_VISIBLE} of ${filtered().length}. Keep typing to narrow the list.`
                    : `Showing ${MAX_VISIBLE} common options. Type to search all ${filtered().length}.`}
                </span>
                <button type="button" class="combobox-show-all" tabIndex="-1" onMouseDown={(e) => e.preventDefault()} onClick={() => setShowAll(true)}>
                  Show all
                </button>
              </li>
            </Show>
          </Show>
        </ul>
      </Show>
    </div>
  );
}
