
export interface NodePosition {
  x: number;
  y: number;
}

export enum MessageStatus {
  IDLE = 'IDLE',
  SENDING_TO_SWITCH = 'SENDING_TO_SWITCH',
  BROADCASTING = 'BROADCASTING',
  RECEIVED = 'RECEIVED'
}
