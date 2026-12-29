export type UiStrings = {
  pasteLabel: string;
  pasteHint: string;
  check: string;
  needLink: string;
  checking: string;
  verdict: string;
  evidence: string;
  unread: string;
  publicVerdict: string;
  notFoundVerdict: string;
  notYoutube: string;
  failed: string;
  title: string;
  author: string;
  authorPage: string;
  thumbnail: string;
  unreadBody: string;
  sample: string;
  trySample: string;
  sampleCredit: string;
  again: string;
  salesClosed: string;
  backToCheck: string;
  contactName: string;
  contactEmail: string;
  contactMessage: string;
  contactSend: string;
  contactSending: string;
  contactNeedEmail: string;
  contactNeedMessage: string;
  contactSent: string;
  contactFailed: string;
  menu: string;
  closeMenu: string;
};

const en: UiStrings = {
  pasteLabel: "Paste a public video link",
  pasteHint: "A public watch link, not a channel home page.",
  check: "Check this video",
  needLink: "Paste a public video link",
  checking: "Reading the public embed",
  verdict: "Verdict",
  evidence: "Evidence",
  unread: "Unread gaps",
  publicVerdict: "Public video. The verdict covers the title, author, author page, and thumbnail only.",
  notFoundVerdict: "Not found. A channel page has no video embed to read.",
  notYoutube: "That is not a YouTube link.",
  failed: "The public embed did not answer. Check the connection and try again.",
  title: "Title",
  author: "Author",
  authorPage: "Author page",
  thumbnail: "Thumbnail",
  unreadBody: "Watch hours, Shorts views, subscriber count, and whether ads are serving are not on a public embed.",
  sample: "Sample",
  trySample: "Try the sample video",
  sampleCredit: "Public video: Rick Astley, Never Gonna Give You Up",
  again: "Check another",
  salesClosed: "Paid tracking is not on sale yet. The public check stays free.",
  backToCheck: "Check a public video",
  contactName: "Name",
  contactEmail: "Email",
  contactMessage: "Message",
  contactSend: "Send",
  contactSending: "Sending",
  contactNeedEmail: "Add an email so we can reply.",
  contactNeedMessage: "Write the message first.",
  contactSent: "Sent. We will reply to that email.",
  contactFailed: "That did not send. Try again.",
  menu: "Menu",
  closeMenu: "Close menu",
};

export function uiStringsFor(language: string): UiStrings {
  void language;
  return en;
}
