"use client";
import { useParams } from "next/navigation";
export default function TaskPage() {
  const params = useParams();
  const id = params?.id;

  return <h1>Task ID: {id}</h1>;
}