import { Header } from "../Header";
import { Footer } from "../Footer";
import { Btn, Eyebrow, P, display } from "./ui";

export function NotFoundPage() {
  return (
    <div className="min-h-screen bg-[#F5F4EF] flex flex-col">
      <Header currentPage="" />
      <main className="flex-1 pt-40 pb-24 px-5 sm:px-8 lg:px-[80px] max-w-[1440px] mx-auto w-full">
        <Eyebrow>404</Eyebrow>
        <h1 className={`${display} font-semibold tracking-[-0.025em] text-[40px] sm:text-[60px] leading-[1.05] text-[#202321]`}>This page could not be found.</h1>
        <P className="mt-6 max-w-xl">The address may have changed or the page no longer exists. Explore the models or return to the homepage.</P>
        <div className="mt-8 flex flex-wrap gap-3">
          <Btn href="/models">Explore the models</Btn>
          <Btn variant="secondary" href="/">Back to homepage</Btn>
        </div>
      </main>
      <Footer />
    </div>
  );
}
