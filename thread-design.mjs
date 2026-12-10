import { topicKey } from './thread-topics.mjs';

// Bewaar de originele Figma-gegevens zodat tekst, artwork en afmetingen bij elkaar blijven.
// Nieuwe AI-verbindingen komen uit de Netlify Function, niet uit deze ontwerplijst.
export const DESIGN = {
  "catalog": [
    {
      "name": "Frank Ocean",
      "category": "Music",
      "introNode": "2328:6214",
      "readNode": "2328:6122",
      "introHeading": "assets/figma/introHeading-2328-6214.svg",
      "readHeading": "assets/figma/readHeading-2328-6122.svg",
      "photo": "assets/quick-frank.png",
      "description": "An elusive singer, writer and image-maker whose work reshaped the emotional range of modern pop through silence, slowness and ambiguity.",
      "lead": "Frank Ocean's music feels intimate because it leaves room for the listener to finish the thought.",
      "paragraphs": [
        "He first surfaced as a songwriter at the edges of the industry, then stepped forward with a voice that was direct but never overexplained. Channel Orange moved between memory and desire; Blonde broke those ideas into fragments and treated silence like an instrument.",
        "Sparse interviews, controlled visuals and long gaps between releases make each appearance feel considered. The mystery protects the work from becoming background noise."
      ],
      "takeaway": "Frank Ocean made uncertainty feel like a complete artistic language.",
      "logo": "assets/quick-logo.svg",
      "introLogo": "assets/intro-thread-logo.svg",
      "backIcon": "assets/reveal-back.svg",
      "introBack": "assets/reveal-back.svg",
      "nextIcon": "assets/intro-next-arrow.svg",
      "ambiguous": false
    },
    {
      "name": "Wolfgang Tillmans",
      "category": "Photography",
      "introNode": "2328:6253",
      "readNode": "2328:5505",
      "introHeading": "assets/figma/introHeading-2328-6253.svg",
      "readHeading": "assets/figma/readHeading-2328-5505.svg",
      "photo": "assets/reveal-wolfgang.png",
      "description": "A photographer who turned everyday life, club culture and abstraction into a radically open way of seeing the contemporary world.",
      "lead": "Wolfgang Tillmans made the ordinary feel worth looking at again.",
      "paragraphs": [
        "His photographs move freely between friends, nightlife, portraits, landscapes and near-abstract studies of light. Shown in loose grids and careful constellations, they resist a single hierarchy of what matters.",
        "That openness is central to the work: intimacy can sit beside politics, and a casual snapshot can carry the weight of a formal portrait. The meaning emerges through attention and proximity."
      ],
      "takeaway": "Tillmans shows how attention can turn everyday experience into a shared visual language.",
      "logo": "assets/figma/2328-5505-imgThreadLogoExactTrace10.svg",
      "introLogo": "assets/figma/2328-6253-imgThreadLogoExactTrace9.svg",
      "backIcon": "assets/figma/2328-5364-imgArrowRight.svg",
      "introBack": "assets/figma/2328-5364-imgArrowRight.svg",
      "nextIcon": "assets/figma/2328-6253-imgNextIcon.svg",
      "ambiguous": false
    },
    {
      "name": "Device Control",
      "category": "Music",
      "introNode": "2328:6278",
      "readNode": "2328:5585",
      "introHeading": "assets/figma/introHeading-2328-6278.svg",
      "readHeading": "assets/figma/readHeading-2328-5585.svg",
      "photo": "assets/figma/2328-5585-imgImage17.png",
      "description": "An electronic track that turns repetition, texture and atmosphere into a space where sound feels almost visual.",
      "lead": "Device Control turns sound into part of a larger visual experience.",
      "paragraphs": [
        "Wolfgang Tillmans’ track moves between electronic music, repetition and atmosphere. Rather than feeling separate from the image, the sound becomes part of how the work is experienced.",
        "That connection becomes especially interesting through Endless, where music and moving image exist side by side. Instead of simply listening, the viewer is pulled into a space where sound, rhythm and visuals shape each other."
      ],
      "takeaway": "Device Control shows how sound can become part of the visual world.",
      "logo": "assets/figma/2328-5585-imgThreadLogoExactTrace14.svg",
      "introLogo": "assets/figma/2328-6278-imgThreadLogoExactTrace13.svg",
      "backIcon": "assets/reveal-back.svg",
      "introBack": "assets/reveal-back.svg",
      "nextIcon": "assets/figma/2328-6278-imgNextIcon.svg",
      "ambiguous": true
    },
    {
      "name": "Endless",
      "category": "Music",
      "introNode": "2328:6378",
      "readNode": "2328:5664",
      "introHeading": "assets/figma/introHeading-2328-6378.svg",
      "readHeading": "assets/figma/readHeading-2328-5664.svg",
      "photo": "assets/figma/2328-5393-imgImagePlaceholder1.png",
      "description": "A visual album that turns music, repetition and performance into one continuous experience.",
      "lead": "Endless feels less like an album and more like a space you slowly enter.",
      "paragraphs": [
        "Released as a continuous visual project, Endless combines music, performance and minimal imagery into one long experience. Instead of separate songs and videos, everything flows together without clear breaks.",
        "The slow pace and repetition make the project feel closer to experimental film and installation art than a traditional music release. The viewer is not simply watching a story unfold, but spending time inside an atmosphere."
      ],
      "takeaway": "Endless turns an album into a continuous visual experience.",
      "logo": "assets/figma/2328-5664-imgThreadLogoExactTrace18.svg",
      "introLogo": "assets/figma/2328-6378-imgThreadLogoExactTrace17.svg",
      "backIcon": "assets/figma/2328-5421-imgArrowRight.svg",
      "introBack": "assets/reveal-back.svg",
      "nextIcon": "assets/figma/2328-6253-imgNextIcon.svg",
      "ambiguous": true
    },
    {
      "name": "Experimental Film",
      "category": "Film",
      "introNode": "2328:6303",
      "readNode": "2328:5744",
      "introHeading": "assets/figma/introHeading-2328-6303.svg",
      "readHeading": "assets/figma/readHeading-2328-5744.svg",
      "photo": "assets/figma/2328-5421-imgImagePlaceholder1.png",
      "description": "A form of filmmaking that breaks away from traditional storytelling and uses image, sound and rhythm in unexpected ways.",
      "lead": "Experimental film asks what cinema can be when it stops following the usual rules.",
      "paragraphs": [
        "Instead of focusing on a clear plot, experimental films often use repetition, abstraction, unusual editing and atmosphere to create an experience. The meaning can come from how images and sounds are combined rather than from a traditional story.",
        "This makes experimental film closely connected to visual art, performance and video art. It gives filmmakers more freedom to explore mood, identity, memory and perception in ways that conventional cinema often does not."
      ],
      "takeaway": "Experimental film uses cinema as a space to explore ideas rather than just tell a story.",
      "logo": "assets/figma/2328-5744-imgThreadLogoExactTrace21.svg",
      "introLogo": "assets/figma/2328-6303-imgThreadLogoExactTrace21.svg",
      "backIcon": "assets/figma/2328-5421-imgArrowRight.svg",
      "introBack": "assets/figma/2328-5421-imgArrowRight.svg",
      "nextIcon": "assets/figma/2328-6303-imgNextIcon.svg",
      "ambiguous": false
    },
    {
      "name": "Derek Jarman",
      "category": "Film",
      "introNode": "2328:6328",
      "readNode": "2328:5821",
      "introHeading": "assets/figma/introHeading-2328-6328.svg",
      "readHeading": "assets/figma/readHeading-2328-5821.svg",
      "photo": "assets/figma/2328-5449-imgImagePlaceholder2.png",
      "description": "A filmmaker and artist who used cinema to explore identity, memory, politics and personal experience in deeply unconventional ways.",
      "lead": "Derek Jarman treated film as something personal, poetic and experimental.",
      "paragraphs": [
        "Rather than following traditional storytelling, Jarman often used symbolism, fragmented images and atmosphere to express ideas and emotions. His films feel closer to visual art than conventional cinema, which is why his work connects so strongly to experimental filmmaking.",
        "His work also played an important role in queer cinema. Personal experience, sexuality and identity were not side themes, but central parts of the way he made films and understood the world around him."
      ],
      "takeaway": "Jarman used film as a personal space for identity, emotion and experimentation.",
      "logo": "assets/figma/2328-5821-imgThreadLogoExactTrace24.svg",
      "introLogo": "assets/figma/2328-6328-imgThreadLogoExactTrace22.svg",
      "backIcon": "assets/figma/2328-5421-imgArrowRight.svg",
      "introBack": "assets/figma/2328-5421-imgArrowRight.svg",
      "nextIcon": "assets/figma/2328-6328-imgNextIcon.svg",
      "ambiguous": false
    },
    {
      "name": "Blue",
      "category": "Film",
      "introNode": "2328:6353",
      "readNode": "2328:5899",
      "introHeading": "assets/figma/introHeading-2328-6353.svg",
      "readHeading": "assets/figma/readHeading-2328-5899.svg",
      "photo": "assets/figma/2328-5477-imgImagePlaceholder2.png",
      "description": "A film built almost entirely from one colour, using sound, voice and memory to create an intensely personal experience.",
      "lead": "Blue removes almost everything we expect from cinema.",
      "paragraphs": [
        "Instead of traditional images, the film holds on a single blue screen while voices, music and sound carry the story. This forces the viewer to focus on listening, imagination and emotion rather than visual action.",
        "The result feels somewhere between film, sound art and personal diary, turning a simple image into something deeply immersive."
      ],
      "takeaway": "Blue proves that a film can say more by showing less.",
      "logo": "assets/figma/2328-5899-imgThreadLogoExactTrace27.svg",
      "introLogo": "assets/figma/2328-6353-imgThreadLogoExactTrace23.svg",
      "backIcon": "assets/figma/2328-5421-imgArrowRight.svg",
      "introBack": "assets/figma/2328-5421-imgArrowRight.svg",
      "nextIcon": "assets/figma/2328-6303-imgNextIcon.svg",
      "ambiguous": true
    }
  ],
  "related": [
    {
      "name": "Wolfgang Tillmans",
      "category": "Photography",
      "photo": "assets/quick-wolfgang.png",
      "heading": "assets/figma/card-heading-2328-6180.svg",
      "hint": "What does a photographer have to do with Frank Ocean?",
      "root": "2328:6122",
      "node": "2328:6175",
      "surface": "#0e1320"
    },
    {
      "name": "Boys Don’t Cry",
      "category": "Film",
      "photo": "assets/quick-boys.png",
      "heading": "assets/figma/card-heading-2328-6192.svg",
      "hint": "There’s more to this title than you might think.",
      "root": "2328:6122",
      "node": "2328:6187",
      "surface": "#d4ff60"
    },
    {
      "name": "James Baldwin",
      "category": "Books",
      "photo": "assets/quick-baldwin.png",
      "heading": "assets/figma/card-heading-2328-6205.svg",
      "hint": "A writer from another era, connected in an unexpected way.",
      "root": "2328:6122",
      "node": "2328:6199",
      "surface": "#00e5cc"
    },
    {
      "name": "Blonde Cover",
      "category": "Photography",
      "photo": "assets/figma/2328-5505-imgImage14.png",
      "heading": "assets/figma/card-heading-2328-5551.svg",
      "hint": "How did one image come to define the visual identity of Blonde?",
      "root": "2328:5505",
      "node": "2328:5545",
      "surface": "#0e1320"
    },
    {
      "name": "Device Control",
      "category": "Music",
      "photo": "assets/figma/2328-5364-imgImagePlaceholder1.png",
      "heading": "assets/figma/card-heading-2328-5564.svg",
      "hint": "Why does this track sit so close to Frank Ocean’s visual world?",
      "root": "2328:5505",
      "node": "2328:5558",
      "surface": "#4200f6"
    },
    {
      "name": "Queer Photography",
      "category": "Photography",
      "photo": "assets/figma/2328-5505-imgImagePlaceholder2.png",
      "heading": "assets/figma/card-heading-2328-5576.svg",
      "hint": "What can photography reveal about identity, intimacy and culture?",
      "root": "2328:5505",
      "node": "2328:5571",
      "surface": "#0e1320"
    },
    {
      "name": "Endless",
      "category": "Music",
      "photo": "assets/figma/2328-5393-imgImagePlaceholder1.png",
      "heading": "assets/figma/card-heading-2328-5631.svg",
      "hint": "Where does an album stop and a film begin?",
      "root": "2328:5585",
      "node": "2328:5626",
      "surface": "#4200f6"
    },
    {
      "name": "Sound Art",
      "category": "Art",
      "photo": "assets/figma/2328-5585-imgImagePlaceholder2.png",
      "heading": "assets/figma/card-heading-2328-5643.svg",
      "hint": "What happens when sound becomes the artwork itself?",
      "root": "2328:5585",
      "node": "2328:5638",
      "surface": "#f238a7"
    },
    {
      "name": "Visual Albums",
      "category": "Music",
      "photo": "assets/figma/2328-5585-imgImagePlaceholder3.png",
      "heading": "assets/figma/card-heading-2328-5655.svg",
      "hint": "What changes when music is meant to be watched too?",
      "root": "2328:5585",
      "node": "2328:5650",
      "surface": "#4200f6"
    },
    {
      "name": "Video Art",
      "category": "Art",
      "photo": "assets/figma/2328-5664-imgImage18.png",
      "heading": "assets/figma/card-heading-2328-5711.svg",
      "hint": "What happens when video leaves the screen and becomes art?",
      "root": "2328:5664",
      "node": "2328:5705",
      "surface": "#f238a7"
    },
    {
      "name": "Experimental Film",
      "category": "Film",
      "photo": "assets/figma/2328-5421-imgImagePlaceholder1.png",
      "heading": "assets/figma/card-heading-2328-5723.svg",
      "hint": "Where does film go when storytelling stops following the rules?",
      "root": "2328:5664",
      "node": "2328:5718",
      "surface": "#d4ff60"
    },
    {
      "name": "Installation Art",
      "category": "Art",
      "photo": "assets/figma/2328-5664-imgImagePlaceholder2.png",
      "heading": "assets/figma/card-heading-2328-5735.svg",
      "hint": "What changes when the artwork becomes a space you step into?",
      "root": "2328:5664",
      "node": "2328:5730",
      "surface": "#f238a7"
    },
    {
      "name": "Derek Jarman",
      "category": "Film",
      "photo": "assets/figma/2328-5449-imgImagePlaceholder2.png",
      "heading": "assets/figma/card-heading-2328-5788.svg",
      "hint": "How far can film move away from traditional storytelling?",
      "root": "2328:5744",
      "node": "2328:5783",
      "surface": "#d4ff60"
    },
    {
      "name": "Nam June Paik",
      "category": "Art",
      "photo": "assets/figma/2328-5744-imgImagePlaceholder3.png",
      "heading": "assets/figma/card-heading-2328-5800.svg",
      "hint": "What happens when moving image becomes an artwork instead of a film?",
      "root": "2328:5744",
      "node": "2328:5795",
      "surface": "#f238a7"
    },
    {
      "name": "Avant-Garde Cinema",
      "category": "Film",
      "photo": "assets/figma/2328-5744-imgImagePlaceholder4.png",
      "heading": "assets/figma/card-heading-2328-5814.svg",
      "hint": "What happens when filmmakers start breaking the rules on purpose?",
      "root": "2328:5744",
      "node": "2328:5809",
      "surface": "#d4ff60"
    },
    {
      "name": "Queer Cinema",
      "category": "Film",
      "photo": "assets/figma/2328-5821-imgImagePlaceholder2.png",
      "heading": "assets/figma/card-heading-2328-5866.svg",
      "hint": "How did filmmakers turn identity and sexuality into a new cinematic language?",
      "root": "2328:5821",
      "node": "2328:5861",
      "surface": "#d4ff60"
    },
    {
      "name": "Artist Filmmaking",
      "category": "Art",
      "photo": "assets/figma/2328-5821-imgImagePlaceholder3.png",
      "heading": "assets/figma/card-heading-2328-5878.svg",
      "hint": "Where does filmmaking end and visual art begin?",
      "root": "2328:5821",
      "node": "2328:5873",
      "surface": "#f238a7"
    },
    {
      "name": "Blue",
      "category": "Film",
      "photo": "assets/figma/2328-5477-imgImagePlaceholder2.png",
      "heading": "assets/figma/card-heading-2328-5892.svg",
      "hint": "What happens when a film removes almost everything except colour and sound?",
      "root": "2328:5821",
      "node": "2328:5887",
      "surface": "#d4ff60"
    }
  ],
  "pairs": [
    {
      "from": "Frank Ocean",
      "to": "Wolfgang Tillmans",
      "pairNode": "2328:5334",
      "connectionNode": "2328:5937",
      "explanation": "Wolfgang Tillmans photographed Frank Ocean and contributed to the visual world around Frank Ocean’s work. Their connection shows how music and photography can influence each other.",
      "takeaway": "Music becomes image; photography becomes part of the sound.",
      "leftPhoto": "assets/figma/2328-5334-imgImagePlaceholder.jpg",
      "rightPhoto": "assets/reveal-wolfgang.png",
      "connectionLeft": "assets/figma/2328-5334-imgImagePlaceholder.jpg",
      "connectionRight": "assets/reveal-wolfgang.png",
      "thread": "assets/reveal-thread.svg"
    },
    {
      "from": "Wolfgang Tillmans",
      "to": "Device Control",
      "pairNode": "2328:5364",
      "connectionNode": "2328:5967",
      "explanation": "Wolfgang Tillmans is best known for photography, but Device Control shows another side of his practice. The track extends his interest in rhythm, atmosphere and everyday experience beyond the image.",
      "takeaway": "Tillmans takes his visual way of thinking into sound.",
      "leftPhoto": "assets/reveal-wolfgang.png",
      "rightPhoto": "assets/figma/2328-5364-imgImagePlaceholder1.png",
      "connectionLeft": "assets/reveal-wolfgang.png",
      "connectionRight": "assets/quick-baldwin-background.png",
      "thread": "assets/figma/2328-5364-imgVector.svg"
    },
    {
      "from": "Device Control",
      "to": "Endless",
      "pairNode": "2328:5393",
      "connectionNode": "2328:5998",
      "explanation": "Device Control appears in Frank Ocean’s Endless, where music is presented together with a continuous visual performance. The track becomes part of a project that sits somewhere between an album, a film and an installation.",
      "takeaway": "Endless turns listening into a visual experience.",
      "leftPhoto": "assets/figma/2328-5364-imgImagePlaceholder1.png",
      "rightPhoto": "assets/figma/2328-5393-imgImagePlaceholder1.png",
      "connectionLeft": "assets/quick-baldwin-background.png",
      "connectionRight": "assets/figma/2328-5393-imgImagePlaceholder1.png",
      "thread": "assets/reveal-thread.svg"
    },
    {
      "from": "Endless",
      "to": "Experimental Film",
      "pairNode": "2328:5421",
      "connectionNode": "2328:6029",
      "explanation": "Endless moves away from the structure of a traditional music video and uses repetition, duration and minimal storytelling instead. That makes the experience feel closer to experimental film, where mood and image can matter more than a clear narrative.",
      "takeaway": "Endless uses film as an atmosphere, not just a way to tell a story.",
      "leftPhoto": "assets/figma/2328-5393-imgImagePlaceholder1.png",
      "rightPhoto": "assets/figma/2328-5421-imgImagePlaceholder1.png",
      "connectionLeft": "assets/figma/2328-5393-imgImagePlaceholder1.png",
      "connectionRight": "assets/quick-baldwin-background.png",
      "thread": "assets/reveal-thread.svg"
    },
    {
      "from": "Experimental Film",
      "to": "Derek Jarman",
      "pairNode": "2328:5449",
      "connectionNode": "2328:6060",
      "explanation": "Derek Jarman used film as a personal and artistic space rather than just a way to tell a conventional story. His work connects strongly to experimental film through its use of mood, symbolism and unconventional structure.",
      "takeaway": "Jarman turned film into a space for identity, emotion and experimentation.",
      "leftPhoto": "assets/figma/2328-5421-imgImagePlaceholder1.png",
      "rightPhoto": "assets/quick-baldwin-background.png",
      "connectionLeft": "assets/quick-baldwin-background.png",
      "connectionRight": "assets/figma/2328-5449-imgImagePlaceholder2.png",
      "thread": "assets/figma/2328-5449-imgVector.svg"
    },
    {
      "from": "Derek Jarman",
      "to": "Blue",
      "pairNode": "2328:5477",
      "connectionNode": "2328:6091",
      "explanation": "Blue is one of Derek Jarman’s most radical works, replacing traditional imagery with a single field of blue while voices, sound and music carry the experience. The film turns cinema into something more personal and immersive, asking the viewer to listen and imagine rather than simply watch.",
      "takeaway": "Blue strips cinema back to colour, sound and personal experience.",
      "leftPhoto": "assets/quick-baldwin-background.png",
      "rightPhoto": "assets/figma/2328-5477-imgImagePlaceholder2.png",
      "connectionLeft": "assets/figma/2328-5449-imgImagePlaceholder2.png",
      "connectionRight": "assets/figma/2328-5477-imgImagePlaceholder2.png",
      "thread": "assets/figma/2328-5449-imgVector.svg"
    }
  ],
  "identities": [
    {
      "node": "2328:6586",
      "id": "2328:6610",
      "role": "artistLabel",
      "text": "Kendrick Lamar",
      "path": "assets/figma/identity-2328-6610.svg"
    },
    {
      "node": "2328:6586",
      "id": "2328:6617",
      "role": "artistLabel",
      "text": "SZA",
      "path": "assets/figma/identity-2328-6617.svg"
    },
    {
      "node": "2328:6586",
      "id": "2328:6625",
      "role": "artistLabel",
      "text": "The Weeknd",
      "path": "assets/figma/identity-2328-6625.svg"
    },
    {
      "node": "2328:6586",
      "id": "2328:6637",
      "role": "artistLabel",
      "text": "Frank Ocean",
      "path": "assets/figma/identity-2328-6637.svg"
    },
    {
      "node": "2328:6586",
      "id": "2328:6644",
      "role": "artistLabel",
      "text": "Travis Scott",
      "path": "assets/figma/identity-2328-6644.svg"
    },
    {
      "node": "2328:6586",
      "id": "2328:6651",
      "role": "artistLabel",
      "text": "A$AP Rocky",
      "path": "assets/figma/identity-2328-6651.svg"
    },
    {
      "node": "2328:5334",
      "id": "2328:5350",
      "role": "pairLabel",
      "text": "Frank Ocean",
      "path": "assets/figma/identity-2328-5350.svg"
    },
    {
      "node": "2328:5334",
      "id": "2328:5359",
      "role": "pairLabel",
      "text": "Wolfgang Tillmans",
      "path": "assets/figma/identity-2328-5359.svg"
    },
    {
      "node": "2328:5364",
      "id": "2328:5380",
      "role": "pairLabel",
      "text": "Wolfgang Tillmans",
      "path": "assets/figma/identity-2328-5380.svg"
    },
    {
      "node": "2328:5364",
      "id": "2328:5388",
      "role": "pairLabel",
      "text": "DEVICE CONTROL",
      "path": "assets/figma/identity-2328-5388.svg"
    },
    {
      "node": "2328:5393",
      "id": "2328:5408",
      "role": "pairLabel",
      "text": "DEVICE CONTROL",
      "path": "assets/figma/identity-2328-5408.svg"
    },
    {
      "node": "2328:5393",
      "id": "2328:5416",
      "role": "pairLabel",
      "text": "ENDLESS",
      "path": "assets/figma/identity-2328-5416.svg"
    },
    {
      "node": "2328:5421",
      "id": "2328:5436",
      "role": "pairLabel",
      "text": "ENDLESS",
      "path": "assets/figma/identity-2328-5436.svg"
    },
    {
      "node": "2328:5421",
      "id": "2328:5444",
      "role": "pairLabel",
      "text": "experimental film",
      "path": "assets/figma/identity-2328-5444.svg"
    },
    {
      "node": "2328:5449",
      "id": "2328:5464",
      "role": "pairLabel",
      "text": "experimental film",
      "path": "assets/figma/identity-2328-5464.svg"
    },
    {
      "node": "2328:5449",
      "id": "2328:5472",
      "role": "pairLabel",
      "text": "derek jarman",
      "path": "assets/figma/identity-2328-5472.svg"
    },
    {
      "node": "2328:5477",
      "id": "2328:5492",
      "role": "pairLabel",
      "text": "derek jarman",
      "path": "assets/figma/identity-2328-5492.svg"
    },
    {
      "node": "2328:5477",
      "id": "2328:5500",
      "role": "pairLabel",
      "text": "BLUE",
      "path": "assets/figma/identity-2328-5500.svg"
    },
    {
      "node": "2328:5937",
      "id": "2328:5951",
      "role": "connectionLabel",
      "text": "Frank Ocean",
      "path": "assets/figma/identity-2328-5951.svg"
    },
    {
      "node": "2328:5937",
      "id": "2328:5957",
      "role": "connectionLabel",
      "text": "Wolfgang Tillmans",
      "path": "assets/figma/identity-2328-5957.svg"
    },
    {
      "node": "2328:5967",
      "id": "2328:5981",
      "role": "connectionLabel",
      "text": "Wolfgang Tillmans",
      "path": "assets/figma/identity-2328-5981.svg"
    },
    {
      "node": "2328:5967",
      "id": "2328:5988",
      "role": "connectionLabel",
      "text": "DEVICE CONTROL",
      "path": "assets/figma/identity-2328-5988.svg"
    },
    {
      "node": "2328:5998",
      "id": "2328:6013",
      "role": "connectionLabel",
      "text": "DEVICE CONTROL",
      "path": "assets/figma/identity-2328-6013.svg"
    },
    {
      "node": "2328:5998",
      "id": "2328:6019",
      "role": "connectionLabel",
      "text": "ENDLESS",
      "path": "assets/figma/identity-2328-6019.svg"
    },
    {
      "node": "2328:6029",
      "id": "2328:6043",
      "role": "connectionLabel",
      "text": "ENDLESS",
      "path": "assets/figma/identity-2328-6043.svg"
    },
    {
      "node": "2328:6029",
      "id": "2328:6050",
      "role": "connectionLabel",
      "text": "EXPERIMENTAL FILM",
      "path": "assets/figma/identity-2328-6050.svg"
    },
    {
      "node": "2328:6060",
      "id": "2328:6075",
      "role": "connectionLabel",
      "text": "EXPERIMENTAL FILM",
      "path": "assets/figma/identity-2328-6075.svg"
    },
    {
      "node": "2328:6060",
      "id": "2328:6081",
      "role": "connectionLabel",
      "text": "DEREK JARMAN",
      "path": "assets/figma/identity-2328-6081.svg"
    },
    {
      "node": "2328:6091",
      "id": "2328:6105",
      "role": "connectionLabel",
      "text": "DEREK JARMAN",
      "path": "assets/figma/identity-2328-6105.svg"
    },
    {
      "node": "2328:6091",
      "id": "2328:6112",
      "role": "connectionLabel",
      "text": "BLUE",
      "path": "assets/figma/identity-2328-6112.svg"
    }
  ],
  "cardHeadings": [
    {
      "node": "2328:6122",
      "id": "2328:6180",
      "text": "Wolfgang Tillmans",
      "role": "cardHeading",
      "path": "assets/figma/card-heading-2328-6180.svg"
    },
    {
      "node": "2328:6122",
      "id": "2328:6192",
      "text": "Boys Don’t Cry",
      "role": "cardHeading",
      "path": "assets/figma/card-heading-2328-6192.svg"
    },
    {
      "node": "2328:6122",
      "id": "2328:6205",
      "text": "James Baldwin",
      "role": "cardHeading",
      "path": "assets/figma/card-heading-2328-6205.svg"
    },
    {
      "node": "2328:5505",
      "id": "2328:5551",
      "text": "Blonde Cover",
      "role": "cardHeading",
      "path": "assets/figma/card-heading-2328-5551.svg"
    },
    {
      "node": "2328:5505",
      "id": "2328:5564",
      "text": "Device Control",
      "role": "cardHeading",
      "path": "assets/figma/card-heading-2328-5564.svg"
    },
    {
      "node": "2328:5505",
      "id": "2328:5576",
      "text": "Queer Photography",
      "role": "cardHeading",
      "path": "assets/figma/card-heading-2328-5576.svg"
    },
    {
      "node": "2328:5585",
      "id": "2328:5631",
      "text": "Endless",
      "role": "cardHeading",
      "path": "assets/figma/card-heading-2328-5631.svg"
    },
    {
      "node": "2328:5585",
      "id": "2328:5643",
      "text": "Sound Art",
      "role": "cardHeading",
      "path": "assets/figma/card-heading-2328-5643.svg"
    },
    {
      "node": "2328:5585",
      "id": "2328:5655",
      "text": "Visual Albums",
      "role": "cardHeading",
      "path": "assets/figma/card-heading-2328-5655.svg"
    },
    {
      "node": "2328:5664",
      "id": "2328:5711",
      "text": "Video Art",
      "role": "cardHeading",
      "path": "assets/figma/card-heading-2328-5711.svg"
    },
    {
      "node": "2328:5664",
      "id": "2328:5723",
      "text": "Experimental Film",
      "role": "cardHeading",
      "path": "assets/figma/card-heading-2328-5723.svg"
    },
    {
      "node": "2328:5664",
      "id": "2328:5735",
      "text": "Installation Art",
      "role": "cardHeading",
      "path": "assets/figma/card-heading-2328-5735.svg"
    },
    {
      "node": "2328:5744",
      "id": "2328:5788",
      "text": "Derek Jarman",
      "role": "cardHeading",
      "path": "assets/figma/card-heading-2328-5788.svg"
    },
    {
      "node": "2328:5744",
      "id": "2328:5800",
      "text": "Nam June Paik",
      "role": "cardHeading",
      "path": "assets/figma/card-heading-2328-5800.svg"
    },
    {
      "node": "2328:5744",
      "id": "2328:5814",
      "text": "Avant-Garde Cinema",
      "role": "cardHeading",
      "path": "assets/figma/card-heading-2328-5814.svg"
    },
    {
      "node": "2328:5821",
      "id": "2328:5866",
      "text": "Queer Cinema",
      "role": "cardHeading",
      "path": "assets/figma/card-heading-2328-5866.svg"
    },
    {
      "node": "2328:5821",
      "id": "2328:5878",
      "text": "Artist Filmmaking",
      "role": "cardHeading",
      "path": "assets/figma/card-heading-2328-5878.svg"
    },
    {
      "node": "2328:5821",
      "id": "2328:5892",
      "text": "Blue",
      "role": "cardHeading",
      "path": "assets/figma/card-heading-2328-5892.svg"
    }
  ],
  "artists": [
    {
      "name": "Frank Ocean",
      "category": "Music",
      "photo": "assets/figma/2328-6586-imgEditableCardBackgroundAndCornerCutout5.png",
      "label": "assets/figma/identity-2328-6637.svg"
    },
    {
      "name": "Kendrick Lamar",
      "category": "Music",
      "photo": "assets/figma/2328-6586-imgEditableCardBackgroundAndCornerCutout1.png",
      "label": "assets/figma/identity-2328-6610.svg"
    },
    {
      "name": "SZA",
      "category": "Music",
      "photo": "assets/figma/2328-6586-imgEditableCardBackgroundAndCornerCutout2.png",
      "label": "assets/figma/identity-2328-6617.svg"
    },
    {
      "name": "Travis Scott",
      "category": "Music",
      "photo": "assets/figma/2328-6586-imgEditableCardBackgroundAndCornerCutout6.png",
      "label": "assets/figma/identity-2328-6644.svg"
    },
    {
      "name": "A$AP Rocky",
      "category": "Music",
      "photo": "assets/figma/2328-6586-imgEditableCardBackgroundAndCornerCutout7.png",
      "label": "assets/figma/identity-2328-6651.svg"
    },
    {
      "name": "The Weeknd",
      "category": "Music",
      "photo": "assets/figma/2328-6586-imgEditableCardBackgroundAndCornerCutout4.png",
      "label": "assets/figma/identity-2328-6625.svg"
    }
  ],
  "metrics": {
    "assets/figma/identity-2328-6610.svg": {
      "id": "2328:6610",
      "path": "assets/figma/identity-2328-6610.svg",
      "width": 86,
      "height": 10,
      "left": 0.320068359375,
      "top": 2.6201171875,
      "renderWidth": 84.85595703125,
      "renderHeight": 6.5400390625
    },
    "assets/figma/identity-2328-6617.svg": {
      "id": "2328:6617",
      "path": "assets/figma/identity-2328-6617.svg",
      "width": 20,
      "height": 10,
      "left": 0.14990234375,
      "top": 2.60986328125,
      "renderWidth": 18.864990234375,
      "renderHeight": 6.55029296875
    },
    "assets/figma/identity-2328-6625.svg": {
      "id": "2328:6625",
      "path": "assets/figma/identity-2328-6625.svg",
      "width": 60,
      "height": 10,
      "left": 0.179931640625,
      "top": 2.77978515625,
      "renderWidth": 59.145751953125,
      "renderHeight": 6.22021484375
    },
    "assets/figma/identity-2328-6637.svg": {
      "id": "2328:6637",
      "path": "assets/figma/identity-2328-6637.svg",
      "width": 71,
      "height": 12,
      "left": 0.320068359375,
      "top": 3.6201171875,
      "renderWidth": 69.421630859375,
      "renderHeight": 6.5400390625
    },
    "assets/figma/identity-2328-6644.svg": {
      "id": "2328:6644",
      "path": "assets/figma/identity-2328-6644.svg",
      "width": 71,
      "height": 12,
      "left": 0.179931640625,
      "top": 3.60986328125,
      "renderWidth": 70.191650390625,
      "renderHeight": 6.55029296875
    },
    "assets/figma/identity-2328-6651.svg": {
      "id": "2328:6651",
      "path": "assets/figma/identity-2328-6651.svg",
      "width": 65,
      "height": 12,
      "left": 0,
      "top": 3.06982421875,
      "renderWidth": 64.549560546875,
      "renderHeight": 7.740234375
    },
    "assets/figma/identity-2328-5350.svg": {
      "id": "2328:5350",
      "path": "assets/figma/identity-2328-5350.svg",
      "width": 350,
      "height": 30,
      "left": 0.89599609375,
      "top": 9.13623046875,
      "renderWidth": 194.380859375,
      "renderHeight": 18.31201171875
    },
    "assets/figma/identity-2328-5359.svg": {
      "id": "2328:5359",
      "path": "assets/figma/identity-2328-5359.svg",
      "width": 350,
      "height": 30,
      "left": 52.23046875,
      "top": 9.10791015625,
      "renderWidth": 297.31689453125,
      "renderHeight": 18.340087890625
    },
    "assets/figma/identity-2328-5380.svg": {
      "id": "2328:5380",
      "path": "assets/figma/identity-2328-5380.svg",
      "width": 298,
      "height": 30,
      "left": 0.23046875,
      "top": 9.10791015625,
      "renderWidth": 297.31689453125,
      "renderHeight": 18.34033203125
    },
    "assets/figma/identity-2328-5388.svg": {
      "id": "2328:5388",
      "path": "assets/figma/identity-2328-5388.svg",
      "width": 350,
      "height": 30,
      "left": 112.86865234375,
      "top": 9.135986328125,
      "renderWidth": 232.74755859375,
      "renderHeight": 18.31201171875
    },
    "assets/figma/identity-2328-5408.svg": {
      "id": "2328:5408",
      "path": "assets/figma/identity-2328-5408.svg",
      "width": 350,
      "height": 30,
      "left": 0.896484375,
      "top": 9.13623046875,
      "renderWidth": 232.7470703125,
      "renderHeight": 18.31201171875
    },
    "assets/figma/identity-2328-5416.svg": {
      "id": "2328:5416",
      "path": "assets/figma/identity-2328-5416.svg",
      "width": 350,
      "height": 30,
      "left": 230.474609375,
      "top": 9.10791015625,
      "renderWidth": 119.0732421875,
      "renderHeight": 18.340087890625
    },
    "assets/figma/identity-2328-5436.svg": {
      "id": "2328:5436",
      "path": "assets/figma/identity-2328-5436.svg",
      "width": 350,
      "height": 30,
      "left": 0.896484375,
      "top": 9.10791015625,
      "renderWidth": 119.0732421875,
      "renderHeight": 18.34033203125
    },
    "assets/figma/identity-2328-5444.svg": {
      "id": "2328:5444",
      "path": "assets/figma/identity-2328-5444.svg",
      "width": 350,
      "height": 30,
      "left": 71.470703125,
      "top": 9.583984375,
      "renderWidth": 277.6298828125,
      "renderHeight": 17.416015625
    },
    "assets/figma/identity-2328-5464.svg": {
      "id": "2328:5464",
      "path": "assets/figma/identity-2328-5464.svg",
      "width": 280,
      "height": 30,
      "left": 1.470703125,
      "top": 9.583984375,
      "renderWidth": 277.6298828125,
      "renderHeight": 17.416015625
    },
    "assets/figma/identity-2328-5472.svg": {
      "id": "2328:5472",
      "path": "assets/figma/identity-2328-5472.svg",
      "width": 212,
      "height": 30,
      "left": 1.583984375,
      "top": 9.583984375,
      "renderWidth": 209.529296875,
      "renderHeight": 19.739990234375
    },
    "assets/figma/identity-2328-5492.svg": {
      "id": "2328:5492",
      "path": "assets/figma/identity-2328-5492.svg",
      "width": 212,
      "height": 30,
      "left": 1.583984375,
      "top": 9.583984375,
      "renderWidth": 209.529296875,
      "renderHeight": 19.740234375
    },
    "assets/figma/identity-2328-5500.svg": {
      "id": "2328:5500",
      "path": "assets/figma/identity-2328-5500.svg",
      "width": 70,
      "height": 30,
      "left": 1.306640625,
      "top": 9.583984375,
      "renderWidth": 67.9677734375,
      "renderHeight": 17.864013671875
    },
    "assets/figma/identity-2328-5951.svg": {
      "id": "2328:5951",
      "path": "assets/figma/identity-2328-5951.svg",
      "width": 167,
      "height": 21,
      "left": 0.576171875,
      "top": 6.51611328125,
      "renderWidth": 124.958984375,
      "renderHeight": 11.77197265625
    },
    "assets/figma/identity-2328-5957.svg": {
      "id": "2328:5957",
      "path": "assets/figma/identity-2328-5957.svg",
      "width": 167,
      "height": 42,
      "left": 0.10791015625,
      "top": 6.51611328125,
      "renderWidth": 98.28125,
      "renderHeight": 32.77197265625
    },
    "assets/figma/identity-2328-5981.svg": {
      "id": "2328:5981",
      "path": "assets/figma/identity-2328-5981.svg",
      "width": 167,
      "height": 42,
      "left": 0.10791015625,
      "top": 6.51611328125,
      "renderWidth": 98.28125,
      "renderHeight": 32.77197265625
    },
    "assets/figma/identity-2328-5988.svg": {
      "id": "2328:5988",
      "path": "assets/figma/identity-2328-5988.svg",
      "width": 167,
      "height": 21,
      "left": 0.576171875,
      "top": 6.51611328125,
      "renderWidth": 149.623046875,
      "renderHeight": 11.77197265625
    },
    "assets/figma/identity-2328-6013.svg": {
      "id": "2328:6013",
      "path": "assets/figma/identity-2328-6013.svg",
      "width": 167,
      "height": 21,
      "left": 0.576171875,
      "top": 6.51611328125,
      "renderWidth": 149.623046875,
      "renderHeight": 11.77197265625
    },
    "assets/figma/identity-2328-6019.svg": {
      "id": "2328:6019",
      "path": "assets/figma/identity-2328-6019.svg",
      "width": 167,
      "height": 21,
      "left": 0.576171875,
      "top": 6.498046875,
      "renderWidth": 76.546875,
      "renderHeight": 11.7900390625
    },
    "assets/figma/identity-2328-6043.svg": {
      "id": "2328:6043",
      "path": "assets/figma/identity-2328-6043.svg",
      "width": 167,
      "height": 21,
      "left": 0.576171875,
      "top": 6.498046875,
      "renderWidth": 76.546875,
      "renderHeight": 11.7900390625
    },
    "assets/figma/identity-2328-6050.svg": {
      "id": "2328:6050",
      "path": "assets/figma/identity-2328-6050.svg",
      "width": 167,
      "height": 42,
      "left": 0.576171875,
      "top": 6.80419921875,
      "renderWidth": 134.435546875,
      "renderHeight": 32.19580078125
    },
    "assets/figma/identity-2328-6075.svg": {
      "id": "2328:6075",
      "path": "assets/figma/identity-2328-6075.svg",
      "width": 167,
      "height": 42,
      "left": 0.576171875,
      "top": 6.80419921875,
      "renderWidth": 134.435546875,
      "renderHeight": 32.19580078125
    },
    "assets/figma/identity-2328-6081.svg": {
      "id": "2328:6081",
      "path": "assets/figma/identity-2328-6081.svg",
      "width": 167,
      "height": 21,
      "left": 0.576171875,
      "top": 6.80419921875,
      "renderWidth": 134.697265625,
      "renderHeight": 12.68994140625
    },
    "assets/figma/identity-2328-6105.svg": {
      "id": "2328:6105",
      "path": "assets/figma/identity-2328-6105.svg",
      "width": 167,
      "height": 21,
      "left": 0.576171875,
      "top": 6.80419921875,
      "renderWidth": 134.697265625,
      "renderHeight": 12.68994140625
    },
    "assets/figma/identity-2328-6112.svg": {
      "id": "2328:6112",
      "path": "assets/figma/identity-2328-6112.svg",
      "width": 167,
      "height": 21,
      "left": 0.576171875,
      "top": 6.80419921875,
      "renderWidth": 43.693359375,
      "renderHeight": 11.48388671875
    },
    "assets/figma/categoryLabel0-2328-6403.svg": {
      "id": "2328:6434",
      "path": "assets/figma/categoryLabel0-2328-6403.svg",
      "width": 144,
      "height": 27,
      "left": 0.76806640625,
      "top": 9.6640625,
      "renderWidth": 73.462890625,
      "renderHeight": 15.7197265625
    },
    "assets/figma/category-label-2328-6450.svg": {
      "id": "2328:6450",
      "path": "assets/figma/category-label-2328-6450.svg",
      "width": 144,
      "height": 27,
      "left": 0.76806640625,
      "top": 10.07177734375,
      "renderWidth": 52.953125,
      "renderHeight": 14.92822265625
    },
    "assets/figma/category-label-2328-6462.svg": {
      "id": "2328:6462",
      "path": "assets/figma/category-label-2328-6462.svg",
      "width": 144,
      "height": 27,
      "left": 0.76806640625,
      "top": 9.6640625,
      "renderWidth": 83.336181640625,
      "renderHeight": 15.7197265625
    },
    "assets/figma/category-label-2328-6478.svg": {
      "id": "2328:6478",
      "path": "assets/figma/category-label-2328-6478.svg",
      "width": 144,
      "height": 27,
      "left": 0,
      "top": 10.07177734375,
      "renderWidth": 48.6806640625,
      "renderHeight": 14.92822265625
    },
    "assets/figma/category-label-2328-6490.svg": {
      "id": "2328:6490",
      "path": "assets/figma/category-label-2328-6490.svg",
      "width": 144,
      "height": 26,
      "left": 0.7041015625,
      "top": 7.94189453125,
      "renderWidth": 94.848876953125,
      "renderHeight": 14.41015625
    },
    "assets/figma/category-label-2328-6502.svg": {
      "id": "2328:6502",
      "path": "assets/figma/category-label-2328-6502.svg",
      "width": 102,
      "height": 48,
      "left": 0.528076171875,
      "top": 6.68798828125,
      "renderWidth": 101.000244140625,
      "renderHeight": 39.69580078125
    }
  }
};
// Zoek een bekend onderwerp; dubbelzinnige titels vereisen de juiste categorie.
export function designTopic(name, category) {
  const comparisonName = topicKey(name);
  for (const subject of DESIGN.catalog) {
    if (topicKey(subject.name) !== comparisonName) {
      continue;
    }
    if (subject.ambiguous && category !== subject.category) {
      return null;
    }
    return subject;
  }
  return null;
}

// Zoek eerst bij onderwerpen, daarna bij verwante werken en artiesten.
export function designArtwork(name, category) {
  const knownSubject = designTopic(name, category);
  if (knownSubject !== null) {
    return knownSubject;
  }
  const comparisonName = topicKey(name);
  for (const subject of DESIGN.catalog) {
    if (subject.ambiguous && topicKey(subject.name) === comparisonName) {
      return null;
    }
  }
  // Film, lied en tijdschrift kunnen dezelfde titel hebben.
  if (!category && comparisonName === topicKey('Boys Don’t Cry')) {
    return null;
  }
  const artworks = DESIGN.related.concat(DESIGN.artists);
  for (const artwork of artworks) {
    if (topicKey(artwork.name) !== comparisonName) {
      continue;
    }
    if (category && artwork.category !== category) {
      continue;
    }
    return artwork;
  }
  return null;
}

export function designPair(from, to) {
  const fromKey = topicKey(from);
  const toKey = topicKey(to);
  for (const pair of DESIGN.pairs) {
    if (topicKey(pair.from) === fromKey && topicKey(pair.to) === toKey) {
      return pair;
    }
  }
  return null;
}

export function designCategory(name, category) {
  if (category) {
    return category;
  }
  const artwork = designArtwork(name, category);
  if (artwork && artwork.category) {
    return artwork.category;
  }
  return null;
}

export function designLabel(name, role, designNode) {
  const comparisonName = topicKey(name);
  for (const label of DESIGN.identities) {
    if (label.role !== role) {
      continue;
    }
    if (designNode && label.node !== designNode) {
      continue;
    }
    if (topicKey(label.text) === comparisonName) {
      return label.path;
    }
  }
  return null;
}
