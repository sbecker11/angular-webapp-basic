import { HTTP_INTERCEPTORS, provideHttpClient, withInterceptorsFromDi } from '@angular/common/http';
import {
  NgModule,
  provideBrowserGlobalErrorListeners,
  provideZoneChangeDetection,
} from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { BrowserModule } from '@angular/platform-browser';
import { ApiInterceptor } from './api/api.interceptor';
import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';
import { PasswordChangeDialogsComponent } from './auth/password-change-dialogs.component';
import { AlertComponent } from './components/alert.component';
import { ConfirmDialogComponent } from './components/confirm-dialog.component';
import { FormFieldComponent } from './components/form-field.component';
import { LayoutComponent } from './components/layout.component';
import { ModalComponent } from './components/modal.component';
import { PasswordDialogComponent } from './components/password-dialog.component';
import { ServiceStatusNoticeComponent } from './components/service-status-notice.component';
import { ChangePasswordComponent } from './pages/change-password.component';
import { HomeComponent } from './pages/home.component';
import { LoginComponent } from './pages/login.component';
import { NotFoundComponent } from './pages/not-found.component';
import { ProfileComponent } from './pages/profile.component';
import { RegisterComponent } from './pages/register.component';

/** The one module: every component is declared here, and the app-wide providers are set up. */
@NgModule({
  declarations: [
    AppComponent,
    LayoutComponent,
    AlertComponent,
    ConfirmDialogComponent,
    FormFieldComponent,
    ModalComponent,
    PasswordDialogComponent,
    ServiceStatusNoticeComponent,
    PasswordChangeDialogsComponent,
    HomeComponent,
    LoginComponent,
    RegisterComponent,
    ProfileComponent,
    ChangePasswordComponent,
    NotFoundComponent,
  ],
  imports: [BrowserModule, ReactiveFormsModule, AppRoutingModule],
  providers: [
    provideBrowserGlobalErrorListeners(),
    // Change detection by zone.js: the view is checked after every event, timer and answer.
    provideZoneChangeDetection(),
    provideHttpClient(withInterceptorsFromDi()),
    { provide: HTTP_INTERCEPTORS, useClass: ApiInterceptor, multi: true },
  ],
  bootstrap: [AppComponent],
})
export class AppModule {}
