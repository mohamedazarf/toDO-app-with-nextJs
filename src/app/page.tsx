"use client";
import { useSession, signIn, signOut } from "next-auth/react";
import { useState, useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import Search from "@/components/search";
// import {GET,POST,DELETE,PUT} from "../api/todos/route";
type Priority = "low" | "medium" | "high";
type Todo = {
  _id: string;
  text: string;
  completed: boolean;
  priority: Priority;
  dueDate?: string;
  owner: string;
};

export default function Home() {
  const { data: session } = useSession();
  const [todos, setTodos] = useState<Todo[]>([]);
  const [input, setInput] = useState("");
  const [priority, setPriority] = useState<Priority>("medium");
  const [dueDate, setDueDate] = useState("");
  const [editId, setEditId] = useState<number |string | null>(null);
  const [editText, setEditText] = useState("");
  const [editPriority, setEditPriority] = useState<Priority>("medium");
  const [editDueDate, setEditDueDate] = useState("");
  const [dark, setDark] = useState(false);
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [filterPriority, setFilterPriority] = useState<Priority | "all">("all");
  const [selected, setSelected] = useState<string[]>([]);
  const [lastDeleted, setLastDeleted] = useState<Todo | null>(null);
  const [showUndo, setShowUndo] = useState(false);
  const [searchResults, setSearchResults] = useState<Todo[]>([]);

  useEffect(() => {
  if (!session?.user?.email) return; // Wait until session is loaded
  fetch("/api/todos")
    .then(res => res.json())
    .then(data => {
      // Only show todos for the current user
      setTodos(data.filter((todo: Todo) => todo.owner === session.user?.email));
    });
}, [session]);

useEffect(() => {
  if (dark) {
    document.documentElement.classList.add("dark");
  } else {
    document.documentElement.classList.remove("dark");
  }
}, [dark]);




  // Save dark mode preference
  
  useEffect(() => {
  setSearchResults(todos);
}, [todos]);

  // Hide undo after 5 seconds
  useEffect(() => {
    if (showUndo) {
      const timer = setTimeout(() => setShowUndo(false), 5000);
      return () => clearTimeout(timer);
    }
  }, [showUndo]);

  if (!session) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-gray-100 dark:bg-gray-900
      max-w-xl mx-auto mt-10 p-6 bg-white dark:bg-gray-900 rounded-xl shadow-lg min-h-screen transition-colors">
        <h1 className="text-2xl mb-4 text-gray-900 dark:text-gray-100">Hello World</h1>
        <button className="px-4 py-2 bg-blue-600 text-white rounded" onClick={() => signIn()}>Sign in</button>
        <button
          className="mt-4 px-3 py-1 bg-gray-200 dark:bg-gray-700 dark:text-gray-100 rounded"
          onClick={() => setDark(d => !d)}
        >
          Toggle {dark ? "Light" : "Dark"} Mode
        </button>
      </div>
    );
  }
  

    const addTodo = async () => {
    if (input.trim()) {
      const res = await fetch("/api/todos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: input, priority, dueDate,owner:session.user?.email }),
      });
      const newTodo = await res.json();
      setTodos([newTodo, ...todos]);
      setInput("");
      setPriority("medium");
      setDueDate("");
    }
  };

  // Delete todo (DELETE)
  const deleteTodo = async (id: string) => {
    await fetch("/api/todos", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ _id: id }),
    });
    setTodos(todos.filter(todo => todo._id !== id));
  };

  // Toggle complete (PUT)
  const toggleComplete = async (id: string) => {
    const todo = todos.find(t => t._id === id);
    if (!todo) return;
    const res = await fetch("/api/todos", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ _id: id, completed: !todo.completed }),
    });
    const updated = await res.json();
    setTodos(todos.map(t => t._id === id ? updated : t));
  };

  // Edit todo (PUT)
  const saveEdit = async (id: string) => {
    const res = await fetch("/api/todos", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        _id: id,
        text: editText,
        priority: editPriority,
        dueDate: editDueDate,
        owner:session.user?.email
      }),
    });
    const updated = await res.json();
    setTodos(todos.map(t => t._id === id ? updated : t));
    setEditId(null);
    setEditText("");
    setEditPriority("medium");
    setEditDueDate("");
  };


  const undoDelete = () => {
    if (lastDeleted) {
      setTodos([lastDeleted, ...todos]);
      setLastDeleted(null);
      setShowUndo(false);
    }
  };


  const startEdit = (id: string | number, text: string, priority: Priority, dueDate?: string) => {
    setEditId(id);
    setEditText(text);
    setEditPriority(priority);
    setEditDueDate(dueDate || "");
  };

  
  // Priority order for sorting
  const priorityOrder: Record<Priority, number> = { high: 3, medium: 2, low: 1 };

  // Filter and sort todos
  const displayedTodos = searchResults
    .filter(todo => filterPriority === "all" || todo.priority === filterPriority)
    .sort((a, b) =>
      sortOrder === "desc"
        ? priorityOrder[b.priority] - priorityOrder[a.priority]
        : priorityOrder[a.priority] - priorityOrder[b.priority]
    );

  // Bulk actions
  const toggleSelect = (id: number | string) => {
    const idStr = String(id);
    setSelected(selected.includes(idStr) ? selected.filter(sel => sel !== idStr) : [...selected, idStr]);
  };

  const selectAll = () => {
    setSelected(displayedTodos.map(todo => String(todo._id)));
  };

  const clearSelection = () => {
    setSelected([]);
  };

  const bulkDelete = () => {
    const toDelete = todos.filter(todo => selected.includes(todo._id));
    setTodos(todos.filter(todo => !selected.includes(todo._id)));
    setLastDeleted(toDelete[0] || null); // Only allow undo for the first deleted
    setShowUndo(true);
    setSelected([]);
  };

  const bulkComplete = () => {
    setTodos(todos.map(todo => selected.includes(todo._id) ? { ...todo, completed: true } : todo));
    setSelected([]);
  };

  // Overdue check
  const isOverdue = (dueDate?: string, completed?: boolean) => {
    if (!dueDate || completed) return false;
    return new Date(dueDate) < new Date();
  };

  return (
    <div className="max-w-xl mx-auto mt-10 p-4 bg-red-100 dark:bg-gray-900 min-h-screen transition-colors shadow-lg ">
      <Search todos={todos} onResults={setSearchResults} />

      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
          Hello, {session.user?.name || "User"}!
        </h1>
        <div className="flex gap-2">
          <button
            className="px-3 py-1 bg-gray-200 dark:bg-gray-700 dark:text-gray-100 rounded"
            onClick={() => setDark(d => !d)}
          >
            Toggle {dark ? "Light" : "Dark"} Mode
          </button>
          <button className="px-3 py-1 bg-gray-200 dark:bg-gray-700 dark:text-gray-100 rounded" onClick={() => signOut()}>Sign out</button>
        </div>
      </div>
      <div className="flex flex-col sm:flex-row mb-6 gap-2">
        <input
          className="flex-1 border px-2 py-1 rounded-l bg-white dark:bg-gray-800 dark:text-gray-100"
          value={input}
          onChange={e => setInput(e.target.value)}
          placeholder="Add a to-do"
          onKeyDown={e => e.key === "Enter" && addTodo()}
        />
        <select
          className="border px-2 py-1 bg-white dark:bg-gray-800 dark:text-gray-100"
          value={priority}
          onChange={e => setPriority(e.target.value as Priority)}
        >
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>
        <input
          type="date"
          className="border px-2 py-1 bg-white dark:bg-gray-800 dark:text-gray-100"
          value={dueDate}
          onChange={e => setDueDate(e.target.value)}
        />
        <button className="px-4 py-1 bg-blue-600 text-white rounded-r" onClick={addTodo}>Add</button>
      </div>
      <div className="flex mb-4 gap-2 flex-wrap">
        <label className="text-gray-900 dark:text-gray-100">Sort:</label>
        <button
          className={`px-2 py-1 rounded ${sortOrder === "desc" ? "bg-blue-600 text-white" : "bg-gray-200 dark:bg-gray-700 dark:text-gray-100"}`}
          onClick={() => setSortOrder("desc")}
        >
          High → Low
        </button>
        <button
          className={`px-2 py-1 rounded ${sortOrder === "asc" ? "bg-blue-600 text-white" : "bg-gray-200 dark:bg-gray-700 dark:text-gray-100"}`}
          onClick={() => setSortOrder("asc")}
        >
          Low → High
        </button>
        <label className="ml-4 text-gray-900 dark:text-gray-100">Filter:</label>
        <select
          className="border px-2 py-1 bg-white dark:bg-gray-800 dark:text-gray-100"
          value={filterPriority}
          onChange={e => setFilterPriority(e.target.value as Priority | "all")}
        >
          <option value="all">All</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>
        <button
          className="ml-4 px-2 py-1 bg-gray-200 dark:bg-gray-700 dark:text-gray-100 rounded"
          onClick={selectAll}
        >
          Select All
        </button>
        <button
          className="px-2 py-1 bg-gray-200 dark:bg-gray-700 dark:text-gray-100 rounded"
          onClick={clearSelection}
        >
          Clear Selection
        </button>
        <button
          className="px-2 py-1 bg-red-600 text-white rounded"
          onClick={bulkDelete}
          disabled={selected.length === 0}
        >
          Delete Selected
        </button>
        <button
          className="px-2 py-1 bg-green-600 text-white rounded"
          onClick={bulkComplete}
          disabled={selected.length === 0}
        >
          Complete Selected
        </button>
      </div>
      {showUndo && (
        <div className="mb-4">
          <button
            className="px-3 py-1 bg-yellow-400 text-black rounded"
            onClick={undoDelete}
          >
            Undo Delete
          </button>
        </div>
      )}
      <ul>
        <AnimatePresence>
          {displayedTodos.map(todo => (
            <motion.li
              key={todo._id}
              initial={{ opacity: 0, x: -30 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 30 }}
              transition={{ duration: 0.2 }}
              className={`flex items-center mb-2 p-2 rounded ${isOverdue(todo.dueDate, todo.completed) ? "bg-red-100 dark:bg-red-900" : ""}`}
            >
              <input
                type="checkbox"
                checked={selected.includes(todo._id)}
                onChange={() => toggleSelect(todo._id)}
                className="mr-2"
                aria-label="Select to-do"
              />
              <input
                type="checkbox"
                checked={todo.completed}
                onChange={() => toggleComplete(todo._id)}
                className="mr-2"
                aria-label="Mark as completed"
              />
              {editId === todo._id ? (
                <>
                  <input
                    className="border px-1 py-0.5 mr-2 bg-white dark:bg-gray-800 dark:text-gray-100"
                    value={editText}
                    onChange={e => setEditText(e.target.value)}
                    onKeyDown={e => e.key === "Enter" && saveEdit(todo._id)}
                  />
                  <select
                    className="border px-2 py-1 bg-white dark:bg-gray-800 dark:text-gray-100 mr-2"
                    value={editPriority}
                    onChange={e => setEditPriority(e.target.value as Priority)}
                  >
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                  </select>
                  <input
                    type="date"
                    className="border px-2 py-1 bg-white dark:bg-gray-800 dark:text-gray-100 mr-2"
                    value={editDueDate}
                    onChange={e => setEditDueDate(e.target.value)}
                  />
                  <button className="text-green-600 mr-2" onClick={() => saveEdit(todo._id)}>Save</button>
                  <button className="text-gray-500" onClick={() => setEditId(null)}>Cancel</button>
                </>
              ) : (
                <>
                  <span
                    className={`flex-1 ${todo.completed ? "line-through text-gray-400 dark:text-gray-500" : "text-gray-900 dark:text-gray-100"}`}
                    onDoubleClick={() => startEdit(todo._id, todo.text, todo.priority, todo.dueDate)}
                  >
                    {todo.text}
                    <span className={`ml-2 px-2 py-0.5 rounded text-xs font-semibold
                      ${todo.priority === "high" ? "bg-red-500 text-white" : ""}
                      ${todo.priority === "medium" ? "bg-yellow-400 text-black" : ""}
                      ${todo.priority === "low" ? "bg-green-500 text-white" : ""}
                    `}>
                      {todo.priority.charAt(0).toUpperCase() + todo.priority.slice(1)}
                    </span>
                    {todo.dueDate && (
                      <span className={`ml-2 px-2 py-0.5 rounded text-xs font-semibold
                        ${isOverdue(todo.dueDate, todo.completed) ? "bg-red-600 text-white" : "bg-gray-300 dark:bg-gray-700 dark:text-gray-100"}
                      `}>
                        Due: {todo.dueDate}
                      </span>
                    )}
                  </span>
                  <button className="text-yellow-600 mr-2" onClick={() => startEdit(todo._id, todo.text, todo.priority, todo.dueDate)}>Edit</button>
                  <button className="text-red-600" onClick={() => deleteTodo(todo._id)}>Delete</button>
                </>
              )}
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
      <style jsx>{`
        li:hover button {
          opacity: 1;
        }
      `}</style>
    </div>
  );
}