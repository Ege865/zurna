"use client";

import { useMemo, useState } from "react";
import { Check, Search } from "lucide-react";
import type { UserRow } from "@/lib/types";
import { Avatar } from "./Avatar";

/** Checkbox list of people (searchable). */
export function PeoplePicker({
  people,
  selected,
  onToggle,
  exclude = [],
}: {
  people: UserRow[];
  selected: Set<string>;
  onToggle: (id: string) => void;
  exclude?: string[];
}) {
  const [term, setTerm] = useState("");
  const list = useMemo(() => {
    const t = term.trim().toLocaleLowerCase("tr");
    return people.filter(
      (p) =>
        !exclude.includes(p.id) &&
        (!t || p.username.includes(t) || p.name.toLocaleLowerCase("tr").includes(t)),
    );
  }, [people, term, exclude]);

  return (
    <div>
      <div className="px-4 py-2">
        <label className="pill-field flex h-10 items-center gap-2 rounded-lg bg-elev px-3">
          <Search size={18} className="text-muted" aria-hidden />
          <span className="sr-only">Kişi ara</span>
          <input
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            placeholder="Ara"
            autoCapitalize="none"
            className="h-full min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-muted"
          />
        </label>
      </div>
      {list.length === 0 ? (
        <p className="px-8 py-10 text-center text-muted">
          {people.length === 0 ? "Gruba ekleyebilmek için önce birilerini takip et ya da onlarla mesajlaş." : "Bu aramayla eşleşen kimse yok."}
        </p>
      ) : (
        <ul>
          {list.map((p) => {
            const on = selected.has(p.id);
            return (
              <li key={p.id}>
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={on}
                  onClick={() => onToggle(p.id)}
                  className="flex w-full items-center gap-3 px-4 py-2 text-left hover:bg-elev-2"
                >
                  <Avatar src={p.avatar} username={p.username} size={44} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{p.username}</span>
                    <span className="block truncate text-muted">{p.name}</span>
                  </span>
                  <span
                    aria-hidden
                    className={`grid size-6 place-items-center rounded-full border-2 ${
                      on ? "border-accent bg-accent text-white" : "border-line"
                    }`}
                  >
                    {on && <Check size={14} strokeWidth={3} />}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
