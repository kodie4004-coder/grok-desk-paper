# Mascot options (preview, not rolled out)

These are three candidates to replace Nova as the app's guide. None of them looks like a robot or glows. All are warm, flat cartoon characters that read well at 40px. In the app, **Me → New mascot ideas** shows each one with an idle animation, an expression sheet (celebrating, thinking, gentle caution) and a "This one" button. The pick is saved only on the device (`gd.mascotPick`) and changes nothing else.

| Option | Art | Why it fits |
| --- | --- | --- |
| **Penny the Fox**: a curious explorer with a copper scarf and a savings satchel | `brand/mascots/fox.webp`, `fox-sheet.webp`, `fox.mp4` | Clever and quick, but plans ahead. Easy to animate, and it reads at small sizes. |
| **Pip the Penny**: a copper penny with a sprout that grows | `brand/mascots/pip.webp`, `pip-sheet.webp`, `pip.mp4` | The app's name made real. The sprout gives a built-in progress story (seed → leaves → tree) that pairs with streaks. |
| **Cappy the Capybara**: calm, in a mustard beanie | `brand/mascots/cappy.webp`, `cappy-sheet.webp`, `cappy.mp4` | The anti-FOMO guide. Steady and unbothered, which fits "don't chase the hype." |

Rolling out the winner later means swapping the art in `nova/`, the orb and the celebration states, writing a new name into `MANAGER_NAME`, and running a contrast and screenshot pass in both themes.

The art was made with Higgsfield. Portraits and expression sheets use Nano Banana 2.1; the 4-second idle loops use Seedance 2.5 at 480p.
