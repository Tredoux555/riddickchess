import type { Metadata } from "next";
import Script from "next/script";
import "./globals.css";
import Providers from "@/components/Providers";

export const metadata: Metadata = {
  title: "Riddick's chess website, play online for free",
  description: "Play chess with friends and family online",
  icons: {
    icon: '/favicon.ico',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <Script id="ngrok-warning-handler" strategy="beforeInteractive">
          {`
            (function() {
              // Handle ngrok browser warning page
              if (typeof window !== 'undefined' && 
                  (window.location.hostname.includes('ngrok-free.app') || 
                   window.location.hostname.includes('ngrok.io'))) {
                // Check if we're on the ngrok warning page
                if (document.body && document.body.textContent && 
                    document.body.textContent.includes('ngrok')) {
                  // Try to find and click the "Visit Site" button
                  setTimeout(function() {
                    var buttons = document.querySelectorAll('button, a');
                    for (var i = 0; i < buttons.length; i++) {
                      var btn = buttons[i];
                      var text = btn.textContent || btn.innerText || '';
                      if (text.toLowerCase().includes('visit') || 
                          text.toLowerCase().includes('continue') ||
                          btn.href) {
                        if (btn.href) {
                          window.location.href = btn.href;
                          return;
                        } else {
                          btn.click();
                          return;
                        }
                      }
                    }
                  }, 500);
                }
              }
            })();
          `}
        </Script>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
