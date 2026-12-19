# Beta tester guide

Refs issue #54 (F24-407). Thank you for testing Fahr24. This page explains how to report what you find.

## What to expect

Fahr24 compares ride options. In the beta, some data is demo or estimate data and is labelled as such (for example DEMO). Prices and waiting times are not guaranteed. Report anything that looks wrong, confusing or broken, including text that is unclear or misleading.

## Privacy first

Never send us any of the following, in text or in screenshots:

- addresses of your home or other real places, or coordinates
- email addresses
- passwords, codes (OTP), cookies or tokens of Uber, Bolt, FREENOW or any other account
- payment data

Fahr24 never asks you for ride-platform passwords or codes. If a screen asks for them, that is a bug: report it without entering anything. Describe locations in general terms ("a trip across the city centre") or use public landmarks. Crop or blur screenshots before sending.

## How to report

### 1. GitHub issue (preferred)

If you have a GitHub account, open the form:

<https://github.com/ahmaddev27/fahr24/issues/new?template=beta-feedback.yml>

The form template is `.github/ISSUE_TEMPLATE/beta-feedback.yml`. Fill in:

- App version and build
- Platform (iOS or Android), OS version and device model
- What happened and what you expected
- Steps to reproduce, if you know them
- Screenshots (check them against the privacy list first)

One problem per issue helps us most.

### 2. TestFlight feedback (iOS, option)

TestFlight has built-in feedback: take a screenshot in the app, or open the app's TestFlight page, and choose "Send Beta Feedback". It includes the build and device information automatically. This depends on the iOS beta being distributed through TestFlight (not set up yet; see F24-403). The same privacy rules apply to the text and screenshots you send.

### 3. Testers without a GitHub account

**Channel for non-GitHub testers: to be decided by the founders.** Until it is decided and documented here, testers without a GitHub account should send feedback to the person who invited them, and that person can open the GitHub form on their behalf. Possible options to decide between: TestFlight feedback only, a form, or a dedicated mailbox. No address or link is published yet.

## What happens next

We read every report. Issues with the `beta-feedback` label are triaged by the team. You may get follow-up questions in the issue.
