# GetGo Travel

A Vietnam travel agency website. Editors manage content in the CMS; travelers browse it on the public site.

## Content publishing

**Document**:
A single piece of editorial content in the CMS, such as a cruise, tour, guide, blog post, FAQ entry or the site settings. Each has one or more locale **Translations**.
_Avoid_: Item, entry, record

**Translation**:
The locale-specific text of a **Document** (one per locale), kept separate from the Document's language-independent fields.
_Avoid_: Localization, locale copy

**Asset**:
An uploaded image or file in the CMS media library. An Asset alone never appears on the site; it appears only once a published **Document** references it.
_Avoid_: Media, upload, item

**Publish**:
The editor action that makes a **Document**'s current draft the version travelers can see. Uploading an **Asset** or saving a draft is not a Publish.
_Avoid_: Save, push, deploy

**Publish lag**:
The time between a **Publish** and the moment travelers loading an affected page see the change.
_Avoid_: Cache delay, propagation time
