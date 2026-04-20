import Image from "next/image";

export default function Loading() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background fixed inset-0 z-100 backdrop-blur-sm">
      <div className="text-center space-y-4">
        <div className="relative h-16 w-16 mx-auto">
            <Image
            src="/images/logo.png"
            alt="Loading ThishVerse"
            fill
            sizes="64px"
            className="object-contain animate-[spin_5s_linear_infinite]"
          />
        </div>
        <div className="flex flex-col items-center">
            <span className="text-xl font-black tracking-tighter" style={{ fontFamily: 'var(--font-poppins), sans-serif' }}>
                <span className="gradient-text">THISH</span>VERSE
            </span>
            <div className="mt-2 flex gap-1.5">
                <div className="h-1 w-1 rounded-full bg-primary animate-bounce [animation-delay:-0.3s]" />
                <div className="h-1 w-1 rounded-full bg-primary animate-bounce [animation-delay:-0.15s]" />
                <div className="h-1 w-1 rounded-full bg-primary animate-bounce" />
            </div>
        </div>
      </div>
    </div>
  );
}
