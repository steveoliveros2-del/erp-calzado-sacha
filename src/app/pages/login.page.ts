import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { IonContent, IonInput, IonButton, IonItem } from '@ionic/angular/standalone';
import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule, IonContent, IonInput, IonButton, IonItem],
  template: `
    <ion-content class="ion-padding">
      <div style="max-width:360px;margin:12vh auto 0">
        <h1 style="font-weight:700">◆ Taller ERP</h1>
        <ion-item><ion-input label="Correo" labelPlacement="floating" type="email" [(ngModel)]="email" /></ion-item>
        <ion-item><ion-input label="Contraseña" labelPlacement="floating" type="password" [(ngModel)]="pass" (keyup.enter)="entrar()" /></ion-item>
        @if (error) { <p style="color:#B23A2A">{{ error }}</p> }
        <ion-button expand="block" style="margin-top:16px" (click)="entrar()">Entrar</ion-button>
      </div>
    </ion-content>`,
})
export class LoginPage {
  private auth = inject(AuthService);
  private router = inject(Router);
  email = ''; pass = ''; error = '';

  async entrar() {
    try { await this.auth.login(this.email, this.pass); this.router.navigate(['/']); }
    catch { this.error = 'Correo o contraseña incorrectos'; }
  }
}
