import { Clamp } from '../../shared/clamp';
import { AgGridAngular, ICellRendererAngularComp } from 'ag-grid-angular';
import { AllCommunityModule, ColDef, ICellRendererParams, themeQuartz } from 'ag-grid-community';
import { Component, inject, input } from '@angular/core';
import { StayActions } from '../shared/stay-actions';
import { money } from '../utils/stay';
import { Stay } from '../models/hotel';
import { Preferences } from '../core/preferences.service';
@Component({ imports: [Clamp], template: '<span [spClamp]="name"></span>' })
class GuestCell implements ICellRendererAngularComp {
  name = '';
  agInit(params: ICellRendererParams<Stay>) {
    this.name = params.data?.name ?? '';
  }
  refresh(params: ICellRendererParams<Stay>) {
    this.agInit(params);
    return true;
  }
}
@Component({
  imports: [StayActions],
  template: `@if (stay) {
    <sp-stayactions [stay]="stay" />
  }`,
})
class ActionCell implements ICellRendererAngularComp {
  stay?: Stay;
  agInit(params: ICellRendererParams<Stay>) {
    this.stay = params.data;
  }
  refresh() {
    return false;
  }
}
@Component({
  selector: 'sp-reservation-grid',
  imports: [AgGridAngular],
  template: `<ag-grid-angular
    [theme]="theme"
    [modules]="modules"
    [columnDefs]="cols"
    [defaultColDef]="defaults"
    [rowHeight]="prefs.options().compact ? 46 : 60"
    [rowData]="rows()"
    [pagination]="true"
    [paginationPageSize]="10"
    [paginationPageSizeSelector]="[10, 20, 50]"
    domLayout="autoHeight"
    [suppressCellFocus]="false"
  />`,
})
export class ReservationGrid {
  readonly rows = input.required<Stay[]>();
  readonly prefs = inject(Preferences);
  readonly modules = [AllCommunityModule];
  readonly theme = themeQuartz.withParams({
    fontFamily: 'Segoe UI, sans-serif',
    headerBackgroundColor: '#f8fafc',
    borderColor: '#e2e8f0',
    fontSize: 13,
  });
  readonly defaults: ColDef = { sortable: true, resizable: true, flex: 1, minWidth: 96 };
  readonly cols: ColDef<Stay>[] = [
    { field: 'name', headerName: 'Guest', cellRenderer: GuestCell, minWidth: 132 },
    { field: 'room.number', headerName: 'Room', minWidth: 78, maxWidth: 94 },
    { field: 'from', headerName: 'Arrival', minWidth: 110 },
    { field: 'to', headerName: 'Departure', minWidth: 115 },
    { field: 'status', minWidth: 112 },
    {
      headerName: 'Due',
      valueGetter: (p) => (p.data?.status === 'Cancelled' ? 0 : p.data?.due),
      valueFormatter: (p) => money(p.value),
    },
    { headerName: 'Actions', cellRenderer: ActionCell, minWidth: 210, sortable: false },
  ];
}
