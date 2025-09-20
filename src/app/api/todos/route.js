import clientPromise from "@/lib/mongodb";
import { NextRequest } from "next/server";
import { ObjectId } from "mongodb";

// Helper to get the todos database
async function getDb() {
  const client = await clientPromise;
  return client.db("todos");
}

export async function GET() {
  const db = await getDb();
  const todos = await db.collection("todos").find({}).sort({ _id: -1 }).toArray();
  return Response.json(todos);
}

export async function POST(req) {
  const { text, priority, dueDate,owner } = await req.json();
  const db = await getDb();
  const result = await db.collection("todos").insertOne({
    text,
    priority,
    dueDate,
    completed: false,
    owner
  });
  const todo = await db.collection("todos").findOne({ _id: result.insertedId });
  return Response.json(todo);
}

export async function PUT(req) {
  const { _id, ...data } = await req.json();
  const db = await getDb();
  await db.collection("todos").updateOne({ _id: new ObjectId(_id) }, { $set: data });
  const todo = await db.collection("todos").findOne({ _id: new ObjectId(_id) });
  return Response.json(todo);
}

export async function DELETE(req) {
  const { _id } = await req.json();
  const db = await getDb();
  await db.collection("todos").deleteOne({ _id: new ObjectId(_id) });
  return Response.json({ success: true });
}