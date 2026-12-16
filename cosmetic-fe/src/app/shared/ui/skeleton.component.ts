import { Component, input } from '@angular/core';

@Component({
  selector: 'app-skeleton',
  template: `<div [class]="'skeleton ' + className()" aria-hidden="true"></div>`, 
})
export class SkeletonComponent {
  readonly className = input('h-4 w-full');
}
