import { Request, Response, NextFunction } from 'express';
import { k8sService } from '../services/k8sService.js';

export const getK8sOverview = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const overview = await k8sService.getClusterOverview();
    res.json({
      success: true,
      data: overview,
    });
  } catch (err) {
    next(err);
  }
};

