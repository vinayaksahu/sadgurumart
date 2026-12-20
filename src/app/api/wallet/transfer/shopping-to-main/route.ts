import { NextResponse } from 'next/server';

export async function POST() {
  return NextResponse.json(
    {
      error:
        'शॉपिंग वॉलेट से मेन वॉलेट में ट्रांसफर नियमानुसार सख्त प्रतिबंधित है। आप केवल P2P वॉलेट में ट्रांसफर कर सकते हैं (Transfer from Shopping Wallet to Main Wallet is strictly prohibited. Only P2P Wallet transfer is allowed).',
    },
    { status: 403 }
  );
}

export async function GET() {
  return NextResponse.json(
    {
      allowed: false,
      message: 'Shopping Wallet to Main Wallet transfer is permanently disabled.',
    },
    { status: 403 }
  );
}
