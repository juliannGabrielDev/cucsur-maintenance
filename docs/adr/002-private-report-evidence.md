# ADR 002 · Private report evidence

**Status** Implemented for the pilot. Verify recovery and measured database growth before campus exposure.

Use PostgreSQL for the pilot's bounded report images. An upload is a pending, uploader-owned record. Report creation claims pending records in the same transaction as the report and its initial history. An hourly job removes expired pending records. Attached records remain with the report through closure and cancellation.

Normalize JPEG, PNG and WebP uploads to bounded WebP images with metadata removed. The authenticated download checks the current account and matches the evidence to the requested report and the viewer's current scope. Web renders authenticated responses from temporary object URLs. Mobile sends authorization to the configured API and disables the Expo image cache for evidence.

The pilot starts without legacy production records. Existing development URLs and disk files are preserved, and the old static media route is disabled. If a future deployment needs to carry existing evidence forward, import and validate the files into owned report records before enabling access. Coordinate web, mobile and API releases because the upload response and attachment submission now use IDs.

PostgreSQL backups capture report state and managed image bytes together. Include the additional storage in sizing and test image retrieval after recovery. Object storage and institutional retention duration can be evaluated once operating measurements and IT policy are available.
