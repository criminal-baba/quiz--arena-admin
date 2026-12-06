import type { LiveRoom } from '../api/types';

export const QUESTIONS_PER_GAME = 15;

export const roomTitle = (room: LiveRoom) =>
  room.is_private ? `Private room, ${room.size}` : `${room.size}-player room`;

export function roomStatus(room: LiveRoom) {
  if (room.status === 'running') {
    return room.question_position
      ? `Question ${room.question_position} of ${QUESTIONS_PER_GAME}`
      : 'Playing';
  }
  return room.status === 'ready' ? 'Starting soon' : 'Waiting for players';
}
