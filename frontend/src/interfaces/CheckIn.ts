export type Mood = 'Very low' | 'Low' | 'Okay' | 'Good' | 'Great';

export interface CheckIn {
  mood: Mood | null;
  note: string;
}
export interface CheckInEntry extends CheckIn {
  _id: string;
  dateKey?: string;
  savedAt: string;
}
