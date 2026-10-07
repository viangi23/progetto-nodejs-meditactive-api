import { Goal } from '../models/Goal.js';

/** Obiettivi predefiniti proposti da MeditActive. */
export const DEFAULT_GOALS = [
  { title: 'Meditare 10 minuti al giorno', description: 'Una sessione quotidiana di almeno 10 minuti.', category: 'mindfulness', coins: 10 },
  { title: 'Respirazione consapevole', description: 'Tre pause di respirazione guidata durante la giornata.', category: 'mindfulness', coins: 5 },
  { title: 'Meditazione serale prima di dormire', description: 'Rilassarsi con una pratica breve prima di andare a letto.', category: 'salute', coins: 8 },
  { title: 'Dormire almeno 7 ore', description: 'Riposare in modo regolare per sentirsi più energici.', category: 'salute', coins: 8 },
  { title: 'Camminata di 30 minuti', description: 'Muoversi all\'aria aperta ogni giorno.', category: 'salute', coins: 10 },
  { title: 'Diario della gratitudine', description: 'Scrivere ogni sera tre cose per cui essere grati.', category: 'crescita', coins: 6 },
  { title: 'Leggere 20 pagine', description: 'Dedicare del tempo alla lettura di crescita personale.', category: 'crescita', coins: 6 },
  { title: 'Una giornata senza smartphone', description: 'Ridurre le distrazioni digitali per un\'intera giornata.', category: 'crescita', coins: 15 },
  { title: 'Piantare un albero', description: 'Usare le monete guadagnate per piantare un albero.', category: 'ambiente', coins: 20 },
  { title: 'Sostenere una raccolta fondi', description: 'Donare monete virtuali a un progetto a impatto sociale.', category: 'sociale', coins: 20 },
];

/** Inserisce (o aggiorna) gli obiettivi predefiniti. Si può rilanciare senza creare duplicati. */
export async function seedGoals() {
  await Promise.all(
    DEFAULT_GOALS.map((goal) => Goal.updateOne({ title: goal.title }, { $set: goal }, { upsert: true })),
  );
  return Goal.countDocuments();
}
