import { LostPage } from "@/components/lost-page";

export default function MembersNotFound() {
  return (
    <LostPage
      title="No public member pages yet."
      href="/"
      linkLabel="Back to HAM"
      pose="asleep"
    >
      When members publish their pages, this is where you’ll meet them.
    </LostPage>
  );
}
