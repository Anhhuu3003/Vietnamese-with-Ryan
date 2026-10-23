# Material Design 3 (MD3) Project Rules

## Core Guidelines
1. **Typescale**: Always apply MD3 typography (`.md-typescale-*`, `Google Sans`, `Google Sans Text`).
2. **Colors**:
   - Light mode: Pure white `#ffffff` background, Brand Red `#ab2124` primary/titles/icons, Crisp Black `#111827` content text, filled red buttons with white labels.
   - Dark mode: Deep black `#090a0c` background, Brand Yellow `#ffc000` primary/titles/icons, Pure White `#ffffff` content text, filled yellow buttons with black labels.
   - Contrast check: Always evaluate dynamic colors with `isLightColor()`.
3. **Course Colors**: Teachers manage course theme colors dynamically through the `course_colors` table.
4. **Elevation**: Apply MD3 elevation levels 0 to 5 (`.md-elevation-*`).
5. **Shape**: Use MD3 rounded corners: 4px (xs), 8px (sm), 12px (md), 16px (lg), 28px/32px (xl), 9999px (full).
6. **Motion**: Use standard and emphasized MD3 bezier curves (`.md-motion-standard`, `.md-motion-emphasized`).
7. **Components**:
   - Strictly use `MdFilledTextField` for text inputs.
   - Strictly use `MdSnackbar` for feedback and alerts.
   - Strictly use `MdList` & `MdListItem` for classwork and feeds.
   - Strictly use `MdContainedLoading` for loading cards.
   - Strictly use `MdDatePicker` and `MdTimePicker` (dial) for date/time selection.
   - Strictly use `MdDivider` for visual separation.
   - Strictly use `MdCheckbox` for checkboxes.
   - Use MD3 Navigation Rail (`md:w-20`) with indicator pills on iPad/tablet, Navigation Bar on mobile.
8. **Page Layouts & Spacing**:
   - Page Container: Must use `.md-page-layout` or `w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 flex-1 flex flex-col`.
   - Page Header: Must use `.md-header-bar` (`flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[var(--app-border)] mb-6 sm:mb-8`) with `.md-typescale-headline-small sm:.md-typescale-headline-medium` title and `.md-typescale-body-small` subtitle.
   - Card Grids: Must use `.md-card-grid` (`grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6`).
   - Standard Card Dimensions: Must use `.md-card-standard` (`h-[320px] rounded-2xl` with `h-[128px]` header banner, 48px overlapping badge, and `h-14` footer).
