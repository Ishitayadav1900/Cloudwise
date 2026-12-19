import "./globals.css";
import AppShell from "@/components/layout/AppShell";

export const metadata = {
  title: "CloudWise – Cloud Service Model & Cost Advisor",
  description:
    "Interactive cloud dashboard to evaluate IaaS, PaaS, SaaS, deployment models, monthly costs, and 24-hour auto-scaling using the official ABES Cloud rate card.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className="dark">
      <body>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
