import { LostPage } from "@/components/lost-page";

/** Shown when `/m/<slug>` names nobody in the member catalog. */
export default function MemberNotFound() {
  return (
    <LostPage
      title="There’s no member page here."
      href="/members"
      linkLabel="Meet the members"
    >
      This address doesn&#8217;t belong to a HAM member. It may have been
      mistyped, or the page may never have existed.
    </LostPage>
  );
}
