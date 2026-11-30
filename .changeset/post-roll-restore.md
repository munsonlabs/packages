---
'@munsonlabs/video-player': patch
---

After a post-roll on iOS the player now shows the content's last frame instead of resetting to its poster, and a `loop` player plays the content again from the start. The ad's own play and end are no longer reported as the content's, so a looping player no longer replays the ad.
