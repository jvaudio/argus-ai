import { Logger } from '@nestjs/common';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { toRoomKey, type RoomKey } from '../common/types';
import { FeedbackItemEntity } from '../feedback/entities/feedback-item.entity';

@WebSocketGateway({
  namespace: '/feedback',
  cors: {
    origin: '*',
  },
})
export class FeedbackGateway implements OnGatewayConnection {
  private readonly logger = new Logger(FeedbackGateway.name);

  @WebSocketServer()
  server!: Server;

  handleConnection(client: Socket): void {
    this.logger.debug(`Client connected: ${client.id}`);
  }

  @SubscribeMessage('join-room')
  handleJoinRoom(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: RoomKey,
  ): void {
    void client.join(toRoomKey(payload));
  }

  broadcastItemEvent(
    room: RoomKey,
    eventType: 'created' | 'updated',
    item: FeedbackItemEntity,
  ): void {
    void this.server.to(toRoomKey(room)).emit('feedback-event', {
      eventType,
      item,
    });
  }
}
