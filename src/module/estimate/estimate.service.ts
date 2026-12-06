import { Injectable } from '@nestjs/common';

@Injectable()
export class EstimateService {
  constructor() {}
  create() {
    const newEstimate = `this test`;
    return newEstimate;
  }
  findAll() {
    return 'get all estimate';
  }
  findOne() {
    return 'get estimate by';
  }
  update() {
    return 'update estimate';
  }
  delete() {
    return 'delete estimate';
  }
}
