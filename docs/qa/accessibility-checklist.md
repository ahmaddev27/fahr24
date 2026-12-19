# Accessibility device checklist (F24-408, run in #26)

Run on one real iPhone (VoiceOver) and one real Android phone (TalkBack), in German and English.
Automated checks already cover contrast (`apps/mobile/src/theme/contrast.test.ts`) and source rules
(`apps/mobile/src/a11y/sourceRules.test.ts`); this list covers what only a device can show.

## Setup

- [ ] iOS: Settings > Accessibility > VoiceOver on. Android: Settings > Accessibility > TalkBack on.
- [ ] Largest text: iOS Settings > Display & Brightness > Text Size (drag to max, also try Accessibility > Larger Text). Android Settings > Display > Font size and Display size (largest).
- [ ] Repeat each screen once with the screen reader on, once with largest font size, once with both.

## Every screen

- [ ] Swipe through all elements in order: nothing is skipped, nothing is read twice, order matches the visual order.
- [ ] Every button, link and input announces a meaningful name and role (button, link, text field). No "button" without a name.
- [ ] Decorative text (bullets, repeated field captions) is not read.
- [ ] Every control can be activated by double tap and is easy to hit (at least 44 x 44 pt).
- [ ] At largest font size no text is cut off, overlapped or unreachable; screens scroll where needed.
- [ ] Text is readable in bright light (contrast looks fine on the device).

## Per screen

| Screen                  | Check                                                                                                                                                                                                                                                                                                                                                                                  |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Home                    | Title is a heading; five links are announced as links.                                                                                                                                                                                                                                                                                                                                 |
| Search                  | Pickup and Destination are headings. Each input says its section ("Pickup: Address", "Destination: Latitude"). Address suggestions are read as buttons. Sort chips say "selected". Same-address warning and invalid-input error are announced when they appear.                                                                                                                        |
| Current location        | Button says busy while locating; result (set, denied, error) is announced.                                                                                                                                                                                                                                                                                                             |
| Results                 | Loading is announced, then the result count ("3 offers found"). Each quote card is ONE stop: provider, product, price or "No price", pickup time, availability, source, retrieval time. "Availability unknown" is never read as available. Open and copy buttons are separate stops with provider name. Demo banner is announced as an alert. Sort button announces the current order. |
| Offer detail            | Provider is a heading; fare, factors and tariff source are readable in order; links are announced as links.                                                                                                                                                                                                                                                                            |
| Favorites               | Each row reads label and name; "Remove favorite <name>" is a separate stop. Loading is announced. Guest prompt link works.                                                                                                                                                                                                                                                             |
| Save favorite           | Point and label chips say selected. Name input has a label. Save says disabled until a name is entered. Error is announced.                                                                                                                                                                                                                                                            |
| Sign in                 | Both buttons say disabled and busy while signing in; progress and errors are announced. No field asks for a ride-platform password.                                                                                                                                                                                                                                                    |
| Account                 | Heading, user id, sign-out and delete buttons. Delete confirmation dialog is reachable and readable.                                                                                                                                                                                                                                                                                   |
| Connections             | Each provider is a heading. Buttons read "Connect <provider>" or "Disconnect <provider>" and say busy/disabled. Disabled reason is read.                                                                                                                                                                                                                                               |
| Settings                | Language buttons say selected.                                                                                                                                                                                                                                                                                                                                                         |
| Errors and empty states | Error is announced as an alert; Retry is reachable and works.                                                                                                                                                                                                                                                                                                                          |

## Record

For each failure note: device, OS version, screen, language, screen reader, font size, what was
announced, what was expected. File findings against F24-408.
