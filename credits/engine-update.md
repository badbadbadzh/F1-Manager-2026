# Engine recordings

The game uses excerpts from [live formula 1 racing](https://freesound.org/people/Geoff-Bremner-Audio/sounds/752264/) by [Geoff Bremner](https://linktr.ee/gbaudio), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The original recording captures multiple cars passing a trackside microphone.

The excerpts in `src/engine-recordings.js` were edited into loops, filtered and resampled. At playback the game reduces low-frequency traffic and levels the recurring rise and fall of the pass-by recordings. It adjusts pitch, load, gear changes, tunnel reflections, stereo position and distance using the simulation. The five power-unit variants approximate different sounds using this shared source. They are not individual manufacturer recordings.

The engine sounds are bundled with the game. No downloads or streaming services are needed during play.
