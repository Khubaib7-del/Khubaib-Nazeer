# Portrait requirements

The owner's December 1 addendum supersedes the retouch and hover treatment in PLAN sections 4.2 and 9. In the About phase, use the owner-supplied `portrait.webp` at `public/media/profile/portrait.webp`. Preserve the image as supplied. Above 150 KB, re-encode at WebP quality 80 with unchanged dimensions. The (currently supplied) root JPEG stays local unless the owner confirms it is the source.

Render with next/image using intrinsic dimensions, responsive sizes, and alt text "Portrait of Khubaib Nazeer". Use an ink surround, one mask or clip-path reveal and scale 1.05 to 1, with the static original under reduced motion. Use the portrait beside the name and role in the generated Open Graph image. The content schema defaults `profile.portrait` to the local asset, with Blob replacement in the Vault phase.
