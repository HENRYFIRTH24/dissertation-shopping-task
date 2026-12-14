# Participant ID allocation

The shopping pages request a new ID from the existing Google Apps Script web app. To install the allocator:

1. In the existing Apps Script project, replace its current `doGet` function with the contents of `participant-id-allocation.gs`. Keep the existing `doPost` and its helper functions unchanged.
2. Deploy a new version of the web app, keeping its current execution and access settings.
3. Publish the updated shopping page(s).

The script lock serializes ID allocation and submissions. The allocator also checks IDs already in `ShoppingTaskResponses` before choosing the next number, so existing participants are not assigned again.
