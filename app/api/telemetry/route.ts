import { NextResponse } from "next/server";
import { tick } from "@/lib/simulator";

export async function GET() {
  return NextResponse.json(tick());
}
