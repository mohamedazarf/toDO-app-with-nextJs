import { useState, useMemo } from "react";
import Fuse from "fuse.js";

export default function Search({ todos, onResults }) {
  const [query, setQuery] = useState("");

  // Set up Fuse.js only when todos change
  const fuse = useMemo(
    () =>
      new Fuse(todos, {
        keys: ["text"],
        threshold: 0.4,
      }),
    [todos]
  );

  // Handle search and send results to parent
  const handleChange = (e) => {
    const value = e.target.value;
    setQuery(value);
    if (value.trim() === "") {
      onResults(todos);
    } else {
      const results = fuse.search(value).map((r) => r.item);
      onResults(results);
    }
  };

  return (
    <input
      className="w-full border px-2 py-1 rounded bg-white dark:bg-gray-800 dark:text-gray-100 mb-4"
      placeholder="Search tasks..."
      value={query}
      onChange={handleChange}
    />
  );
}