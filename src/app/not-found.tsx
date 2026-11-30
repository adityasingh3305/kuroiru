import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { BlurFade } from "@/components/ui/blur-fade";
import { cn } from "@/lib/utils";

export default function NotFound() {
  return (
    <div className="grid min-h-[55vh] place-items-center px-2">
      <BlurFade duration={0.35} className="w-full max-w-sm">
        <Card className="bg-card text-center ring-border">
          <CardContent className="px-6 py-10">
            <p className="text-5xl font-bold tracking-tight text-primary">404</p>
            <h1 className="mt-2 text-lg font-semibold text-foreground">Page not found</h1>
            <p className="mt-1.5 text-sm text-muted-foreground">
              We couldn&apos;t find that page or anime entry.
            </p>
            <Link
              href="/"
              className={cn(
                buttonVariants({ variant: "default", size: "lg" }),
                "mt-6 gap-2 px-5 font-medium",
              )}
            >
              <ArrowLeft className="size-4" />
              Back home
            </Link>
          </CardContent>
        </Card>
      </BlurFade>
    </div>
  );
}
