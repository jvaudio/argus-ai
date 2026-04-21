import { CommonModule } from '@angular/common';
import { Component, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { FeedbackOverlayService } from './overlay/feedback-overlay.service';
import { markerStyle } from './utils/marker-positioner.util';

@Component({
  selector: 'app-root',
  imports: [CommonModule, FormsModule],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App implements OnInit {
  readonly pendingComment = signal('');

  constructor(public readonly overlay: FeedbackOverlayService) {}

  async ngOnInit(): Promise<void> {
    await this.overlay.initialize();
  }

  markerStyle(index: number): Record<string, string> {
    const item = this.overlay.visibleItems()[index];
    return markerStyle(item);
  }

  async submitPending(): Promise<void> {
    await this.overlay.submitPending(this.pendingComment());
    this.pendingComment.set('');
  }
}
